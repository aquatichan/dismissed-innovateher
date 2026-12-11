#!/usr/bin/env python3
"""Offline feature ablation on Kaggle's public clinical PMOS/PCOS cohort.

Exports aggregate metrics only. Dependencies: NumPy and openpyxl (for XLSX).
The dataset and trained weights are not distributed or used for patient advice.
"""
import argparse
import csv
import hashlib
import json
from pathlib import Path

import numpy as np

SOURCE = "https://www.kaggle.com/datasets/prasoonkottarathil/polycystic-ovary-syndrome-pcos"
OUTCOME = "PCOS (Y/N)"
AGE = "Age (yrs)"
PATIENT_ID = "Patient File No."
HISTORY = (
    "Cycle(R/I)", "Cycle length(days)", "hair growth(Y/N)",
    "Hair loss(Y/N)", "Pimples(Y/N)", "Weight gain(Y/N)", "Skin darkening (Y/N)",
)
LABS = ("AMH(ng/mL)", "FSH(mIU/mL)", "LH(mIU/mL)", "TSH (mIU/L)", "PRL(ng/mL)")
IMAGING = ("Follicle No. (L)", "Follicle No. (R)", "Avg. F size (L) (mm)", "Avg. F size (R) (mm)")
FEATURE_SETS = {
    "history": HISTORY,
    "labs": HISTORY + LABS,
    "imaging": HISTORY + LABS + IMAGING,
}


def normalize(name):
    return " ".join(str(name).strip().split()).lower()


def read_rows(path):
    if path.suffix.lower() == ".csv":
        with path.open(newline="", encoding="utf-8-sig") as file:
            reader = csv.reader(file)
            columns = next(reader)
            yield from unpack(columns, reader)
    elif path.suffix.lower() == ".xlsx":
        from openpyxl import load_workbook
        workbook = load_workbook(path, read_only=True, data_only=True)
        try:
            rows = workbook["Full_new"].values
            yield from unpack(next(rows), rows)
        finally:
            workbook.close()
    else:
        raise ValueError("Use the original clinical XLSX or a CSV of its Full_new sheet.")


def unpack(columns, rows):
    headers = [normalize(col) for col in columns]
    required = [OUTCOME, AGE, PATIENT_ID, *FEATURE_SETS["imaging"]]
    missing = [key for key in required if normalize(key) not in headers]
    if missing:
        raise ValueError("Missing columns: " + ", ".join(missing))
    for row in rows:
        yield {key: row[i] for key, i in zip(required, map(headers.index, map(normalize, required))) if i < len(row)}


def numeric(value):
    try:
        result = float(value)
    except (ValueError, TypeError):
        return np.nan
    return result if np.isfinite(result) else np.nan


def cohort(path):
    rows = [row for row in read_rows(path) if numeric(row.get(OUTCOME)) in (0, 1)]
    ids = [numeric(row.get(PATIENT_ID)) for row in rows]
    if not rows or not np.isfinite(ids).all() or len(set(ids)) != len(rows):
        raise ValueError("Expected one record per patient. Missing or duplicate IDs prevent a leakage-safe split.")
    rows = sorted(rows, key=lambda row: numeric(row[PATIENT_ID]))
    age = np.array([numeric(row.get(AGE)) for row in rows])
    if not np.isfinite(age).all():
        raise ValueError("Age must be available for the subgroup audit.")
    labels = np.array([int(numeric(row[OUTCOME])) for row in rows])
    return rows, age, labels


def split(age, labels, seed):
    rng = np.random.default_rng(seed)
    train, test = [], []
    for younger in (True, False):
        for label in (0, 1):
            stratum = np.flatnonzero(((age < 25) == younger) & (labels == label))
            if stratum.size < 2:
                raise ValueError("Each age-by-label stratum needs at least two records.")
            rng.shuffle(stratum)
            holdout_size = max(1, min(stratum.size - 1, round(stratum.size * 0.25)))
            test.extend(stratum[:holdout_size])
            train.extend(stratum[holdout_size:])
    return np.array(train), np.array(test)


def feature_matrix(rows, names):
    x = np.array([[numeric(row.get(name)) for name in names] for row in rows])
    cycle_index = names.index("Cycle(R/I)")
    # Keep the two dominant cycle codes (2/4). Treat other codes as missing.
    cycle = x[:, cycle_index]
    x[:, cycle_index] = np.where(cycle == 2, 0, np.where(cycle == 4, 1, np.nan))
    return x


def prepare_features(x, train, test):
    medians = np.nanmedian(x[train], axis=0)
    if not np.isfinite(medians).all():
        raise ValueError("A training feature is entirely missing.")
    x_train = np.where(np.isfinite(x[train]), x[train], medians)
    x_test = np.where(np.isfinite(x[test]), x[test], medians)
    centers = x_train.mean(axis=0)
    deviations = x_train.std(axis=0)
    scale = np.where(deviations > 0, deviations, 1)

    def design(x):
        standardized = np.clip((x - centers) / scale, -8, 8)
        return np.column_stack((np.ones(x.shape[0]), standardized))

    return design(x_train), design(x_test)


def predict(train, labels, test):
    # L2-regularized logistic regression, with an unpenalized intercept.
    weights = np.zeros(train.shape[1])
    step = 1 / (np.linalg.norm(train, ord=2) ** 2 / (4 * len(train)) + 0.02)

    def sigmoid(values):
        return 1 / (1 + np.exp(-np.clip(values, -40, 40)))

    for _ in range(800):
        penalty = weights.copy()
        penalty[0] = 0
        gradient = train.T @ (sigmoid(train @ weights) - labels) / len(train) + 0.02 * penalty
        weights -= step * gradient
    return sigmoid(test @ weights)


def auc(y, p):
    margin = p[y == 1, None] - p[y == 0]
    if margin.size == 0:
        return None
    return float(np.mean((margin > 0) + 0.5 * (margin == 0)))


def metrics(y, p):
    prediction = p >= 0.5
    positive = y == 1
    negative = ~positive
    tp, tn = int((prediction & positive).sum()), int((~prediction & negative).sum())
    fn, fp = int(positive.sum()) - tp, int(negative.sum()) - tn
    return {
        "n": int(y.size), "positives": int(positive.sum()),
        "auc": auc(y, p), "accuracy": float(np.mean(prediction == y)),
        "sensitivity": tp / int(positive.sum()) if positive.any() else None,
        "specificity": tn / int(negative.sum()) if negative.any() else None,
        "brier": float(np.mean((p - y) ** 2)),
        "confusion": {"tp": tp, "tn": tn, "fp": fp, "fn": fn},
    }


def bootstrap(indices, labels, prediction_sets, seed):
    rng = np.random.default_rng(seed)
    positive = indices[labels[indices] == 1]
    negative = indices[labels[indices] == 0]
    aucs = {name: [] for name in prediction_sets}
    differences = []
    for _ in range(1000):
        sample = np.concatenate((rng.choice(positive, positive.size), rng.choice(negative, negative.size)))
        values = {name: auc(labels[sample], predictions[sample]) for name, predictions in prediction_sets.items()}
        for name, value in values.items():
            aucs[name].append(value)
        differences.append(values["imaging"] - values["history"])
    intervals = {name: np.quantile(values, [0.025, 0.975]).tolist() for name, values in aucs.items()}
    return intervals, np.quantile(differences, [0.025, 0.975]).tolist()


def evaluate(path, seed):
    rows, ages, labels = cohort(path)
    train, test = split(ages, labels, seed)
    y = labels[test]
    groups = {"all": np.arange(y.size), "under25": np.flatnonzero(ages[test] < 25), "age25plus": np.flatnonzero(ages[test] >= 25)}
    prediction_sets = {}
    for name, features in FEATURE_SETS.items():
        x_train, x_test = prepare_features(feature_matrix(rows, features), train, test)
        prediction_sets[name] = predict(x_train, labels[train], x_test)
    results = {}
    for group, indices in groups.items():
        intervals, difference = bootstrap(indices, y, prediction_sets, seed + 1)
        models = {
            name: {**metrics(y[indices], predictions[indices]), "auc95": intervals[name]}
            for name, predictions in prediction_sets.items()
        }
        results[group] = {
            "models": models,
            "imagingVsHistoryAucDelta": models["imaging"]["auc"] - models["history"]["auc"],
            "imagingVsHistoryAucDelta95": difference,
        }
    return {
        "source": SOURCE, "inputSha256": hashlib.sha256(path.read_bytes()).hexdigest(), "seed": seed,
        "cohortSize": len(rows), "cohortPositives": int(labels.sum()),
        "ageRange": [int(ages.min()), int(ages.max())],
        "trainSize": int(train.size), "testSize": int(test.size),
        "featureSets": FEATURE_SETS, "groups": results,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--seed", type=int, default=417)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    text = json.dumps(evaluate(args.input, args.seed), indent=2, allow_nan=False) + "\n"
    if args.out:
        args.out.write_text(text, encoding="utf-8")
    else:
        print(text, end="")


if __name__ == "__main__":
    main()
