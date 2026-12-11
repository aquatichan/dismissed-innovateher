import { useState } from 'react';
import { CriteriaGuide } from './CriteriaGuide';
import { BookOpen, ChartNoAxesCombined, ChevronRight, ClipboardCheck, ExternalLink, Route } from 'lucide-react';
import results from './research/pcos-results.json';
import './research.css';

const sections = [
  { id: 'guides', label: 'Guides', Icon: BookOpen },
  { id: 'benchmark', label: 'Offline benchmark', Icon: ChartNoAxesCombined },
  { id: 'roadmap', label: 'Roadmap', Icon: Route },
] as const;

const sources = {
  who: 'https://www.who.int/news-room/fact-sheets/detail/endometriosis',
  nice: 'https://www.nice.org.uk/guidance/ng73/chapter/Recommendations',
  eshre: 'https://academic.oup.com/hropen/article/2022/2/hoac009/6537540',
  nhs: 'https://www.nhs.uk/symptoms/pelvic-pain/',
  fry: 'https://pubmed.ncbi.nlm.nih.gov/39418593/',
  adult: 'https://www.monash.edu/medicine/mchri/pcos/guideline',
  teen: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11899933/',
  ehp: 'https://innovation.ox.ac.uk/licence-details/endometriosis-health-profile-ehp',
  nnoaham: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3679490/pdf/#page=5',
  lee: 'https://doi.org/10.18103/mra.v14i2.7221',
  khan: 'https://arxiv.org/abs/2511.11636',
};

function Source({ url, children }: { url: string; children: string }) {
  return <a href={url} target="_blank" rel="noopener noreferrer" className="research-source">
    {children} <ExternalLink size={13} aria-hidden="true" />
  </a>;
}

const checklist = [
  'Choose the main concern you want to open with.',
  'Bring the brief, relevant results you already have, and your questions.',
  'Write down the agreed next step and when to follow up.',
];

function Guides() {
  return <>
    <div className="research-columns">
      <section className="research-paper">
        <h3>Period or pelvic pain</h3>
        <p>Recurring pain that interrupts school, sleep, work, or daily activities deserves a conversation. Tell your clinician when it happens and what it stops you from doing.</p>
        <p>WHO estimates that endometriosis affects about one in ten women of reproductive age and reports average delays of 4–12 years to diagnosis. A diary can support the conversation. Evidence that a diary shortens delays remains uncertain.</p>
        <div className="research-links">
          <Source url={sources.who}>WHO fact sheet</Source>
          <Source url={sources.nice}>NICE guideline</Source>
          <Source url={sources.eshre}>ESHRE guideline</Source>
        </div>
      </section>
      <section className="research-paper">
        <h3>PMOS, formerly PCOS</h3>
        <p>Polyendocrine metabolic ovarian syndrome is the new name for the condition previously called polycystic ovary syndrome. You may still see both names.</p>
        <dl className="research-criteria">
          <div>
            <dt>Adults</dt>
            <dd>After checking for other causes, clinicians look for at least two features: ovulation problems, evidence of high androgens, or characteristic ovarian findings by ultrasound or AMH. When the first two are documented, the third is usually unnecessary.</dd>
          </div>
          <div>
            <dt>Teens</dt>
            <dd>Clinicians look for both persistent cycle irregularity, assessed in relation to when periods began, and evidence of high androgens after checking for other causes. Ultrasound appearance and AMH do not form part of the adolescent criteria.</dd>
          </div>
        </dl>
        <div className="research-links">
          <Source url={sources.adult}>International guideline</Source>
          <Source url={sources.teen}>Adolescent recommendations</Source>
        </div>
      </section>
    </div>
    <CriteriaGuide />
    <section className="research-paper research-visit">
      <div className="research-subhead">
        <ClipboardCheck size={20} aria-hidden="true" />
        <h3>Prepare for the visit</h3>
      </div>
      <ul className="research-checklist">
        {checklist.map(item => <li key={item}><label><input type="checkbox" /> {item}</label></li>)}
      </ul>
      <div className="research-scripts">
        <details>
          <summary><ChevronRight size={16} aria-hidden="true" /> How can I get started?</summary>
          <blockquote>“I want to start with how this affects my day. Here are the dates and what I had to miss.”</blockquote>
        </details>
        <details>
          <summary><ChevronRight size={16} aria-hidden="true" /> What if I hear “that’s normal”?</summary>
          <blockquote>“I understand that periods can hurt. This keeps me from doing things I need to do. Can we make a plan to check what’s causing it?”</blockquote>
        </details>
        <details>
          <summary><ChevronRight size={16} aria-hidden="true" /> How do I ask about follow-up?</summary>
          <blockquote>“If this keeps happening, when should I come back, and would a referral or another evaluation be appropriate?”</blockquote>
        </details>
      </div>
      <div className="research-links">
        <Source url={sources.nice}>NICE support and referral recommendations</Source>
        <Source url={sources.fry}>Published review of diagnostic delay</Source>
      </div>
    </section>
    <section className="research-paper research-urgent">
      <h3>Urgent symptoms</h3>
      <p>Seek emergency help if pelvic pain is severe or getting worse, or comes with fainting or heavy vaginal bleeding. You can ask a trusted adult to help you get care.</p>
      <Source url={sources.nhs}>NHS guidance on pelvic pain</Source>
    </section>
  </>;
}

const groupLabels = {
  all: 'Full holdout',
  under25: 'Ages 20–24',
  age25plus: 'Ages 25+',
};
const modelLabels = {
  history: 'History proxies',
  labs: 'History + labs',
  imaging: 'History + labs + ultrasound',
};

type Group = keyof typeof groupLabels;
type Model = keyof typeof modelLabels;
const groupKeys = Object.keys(groupLabels) as Group[];
const modelKeys = Object.keys(modelLabels) as Model[];

const fixed = (n: number) => n.toFixed(3);

function Benchmark() {
  const [group, setGroup] = useState<Group>('all');
  const selection = results.groups[group];
  const { n, positives } = selection.models.history;
  const [low, high] = selection.imagingVsHistoryAucDelta95;
  const delta = selection.imagingVsHistoryAucDelta;
  const [ageMin, ageMax] = results.ageRange;

  return <>
    <section className="research-paper research-benchmark">
      <h3>What happens when we add tests?</h3>
      <p>This separate analysis fits the same type of logistic regression to different inputs from a public clinical dataset. Each run uses the same {results.testSize} held-out patients. The app ships no model from this experiment.</p>
      <fieldset className="research-group">
        <legend>Choose a holdout subgroup</legend>
        {groupKeys.map(key => <label key={key}>
          <input type="radio" name="pcos-benchmark-cohort" value={key} checked={group === key} onChange={() => setGroup(key)} />
          <span>{groupLabels[key]}</span>
        </label>)}
      </fieldset>
      <p className="research-cohort" role="status">{n} patients · {positives} with a PCOS label</p>
      <div className="research-chart" aria-hidden="true">
        {modelKeys.map(key => <div className="research-chart-row" key={key}>
          <span>{modelLabels[key]}</span>
          <div className="research-track"><div className="research-bar" style={{ width: `${selection.models[key].auc * 100}%` }} /></div>
          <strong>{fixed(selection.models[key].auc)}</strong>
        </div>)}
        <div className="research-chart-axis"><span>0</span><span>AUROC</span><span>1</span></div>
      </div>
      <div className="research-table-wrap" role="region" aria-label="Holdout metrics table" tabIndex={0}>
        <table className="research-table">
          <caption>Holdout performance at a fixed 0.50 threshold for classification metrics</caption>
          <thead>
            <tr><th scope="col">Features</th><th scope="col">AUROC</th><th scope="col">95% interval</th><th scope="col">Accuracy</th><th scope="col">Sensitivity</th><th scope="col">Specificity</th><th scope="col">Brier</th></tr>
          </thead>
          <tbody>
            {modelKeys.map(key => {
              const m = selection.models[key];
              return <tr key={key}>
                <th scope="row">{modelLabels[key]}</th>
                <td>{fixed(m.auc)}</td>
                <td>{m.auc95.map(fixed).join('–')}</td>
                <td>{fixed(m.accuracy)}</td>
                <td>{fixed(m.sensitivity)}</td>
                <td>{fixed(m.specificity)}</td>
                <td>{fixed(m.brier)}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <p><strong>Paired AUROC change from history to all features:</strong> {delta >= 0 ? '+' : ''}{fixed(delta)} (95% interval {fixed(low)} to {fixed(high)}).</p>
      <p className="research-caveat">The source covers ages {ageMin}–{ageMax}. The under-25 sample has {results.groups.under25.models.history.n} people and includes zero teens. Its small size and single holdout limit any conclusions about age-related performance. Ultrasound findings also contribute to clinical diagnosis, so adding them can make the original labels easier to reproduce. The history fields are structured clinical proxies, with no free-text diary input. The history features include irregular cycles and excess hair, which are themselves diagnostic criteria, so part of the history AUROC is built into the labels rather than learned.</p>
      {group === 'under25' && <p>Resampling a tiny group with perfectly ranked predictions can yield a zero-width AUROC interval, even when performance on a new group is uncertain.</p>}
      <details className="research-method">
        <summary><ChevronRight size={16} aria-hidden="true" /> Method and feature list</summary>
        <p>{results.cohortSize} records, one per patient, with {results.cohortPositives} positive labels. The split stratifies jointly by age group and label (seed {results.seed}, train n={results.trainSize}, holdout n={results.testSize}). Median imputation and scaling use training data only. Intervals use 1,000 paired, label-stratified resamples of the held-out predictions and capture only variability within this fixed test set. AUROC measures how well predictions rank cases above non-cases. Brier is mean squared probability error, where lower is better.</p>
        <ul>
          <li>History: cycle pattern and length, hair growth and loss, acne, weight gain, and skin darkening.</li>
          <li>Labs added: AMH, FSH, LH, TSH, and prolactin.</li>
          <li>Imaging added: follicle counts and average follicle size for both ovaries.</li>
        </ul>
        <p>Run <code>python3 scripts/evaluate_pcos.py PCOS_data_without_infertility.xlsx</code> from the source checkout. Only aggregate outputs are included.</p>
      </details>
      <Source url={results.source}>Kaggle source dataset</Source>
    </section>
    <section className="research-paper">
      <h3>Published numbers in context</h3>
      <p><strong>Endometriosis:</strong> Nnoaham and colleagues reported 0.683 AUROC for the full any-stage model without ultrasound and 0.849 for a stage III/IV model that used ultrasound. Participants were already scheduled for surgery. In a different study, Lee and colleagues reported 0.674 for a model using six clinical variables, including hormone abnormality and infertility.</p>
      <div className="research-links">
        <Source url={sources.nnoaham}>Nnoaham et al.</Source>
        <Source url={sources.lee}>Lee et al.</Source>
      </div>
      <p><strong>PMOS:</strong> A 2025 preprint reports 90.8% overall accuracy in its clinical-feature model and 69.2% in its under-25 subgroup. Those estimates come from a different pipeline and should stay tied to that study. Follicle counts were among its most important inputs.</p>
      <Source url={sources.khan}>Khan and Tabassum preprint</Source>
    </section>
  </>;
}

function Roadmap() {
  return <>
    <section className="research-paper">
      <h3>Test if the brief helps in a real visit</h3>
      <ol className="research-roadmap">
        <li><strong>Review the form and the brief.</strong> Ask a clinician or school nurse where a question could be misunderstood and which details they would need clarified. Review is pending.</li>
        <li><strong>Run a small usability comparison.</strong> Using fictional cases, compare time and completeness against an existing visit-prep questionnaire. Record where people correct or reject an extraction.</li>
        <li><strong>Study benefit prospectively.</strong> A clinic partner and research ethics review would be needed before enrolling patients or measuring visit quality, access to follow-up, or time to referral.</li>
        <li><strong>Validate with independent data.</strong> The two conditions need separately governed, consented datasets, including enough teens to report age-specific performance. A clinical imaging or lab benchmark cannot answer how accurately a diary captures a patient’s experience.</li>
      </ol>
    </section>
    <section className="research-paper">
      <h3>Questionnaires and data access</h3>
      <p>A questionnaire can organize symptoms, and a quality-of-life instrument can describe daily impact. Clinical adoption of a named instrument requires the authorized questions and its scoring instructions. Oxford University Innovation licenses the EHP-30 quality-of-life instrument.</p>
      <div className="research-links">
        <Source url={sources.ehp}>EHP-30 licensing</Source>
        <Source url="https://www.ukbiobank.ac.uk/use-our-data/apply-for-access/">UK Biobank access</Source>
        <Source url="https://www.researchallofus.org/">All of Us research program</Source>
      </div>
    </section>
  </>;
}

export function Research() {
  const [section, setSection] = useState<typeof sections[number]['id']>('guides');
  return <section className="research" aria-labelledby="research-title">
    <header className="research-header">
      <h2 id="research-title">Evidence &amp; research</h2>
      <p>Appointment guides, published findings, and a reproducible holdout experiment.</p>
    </header>
    <nav className="research-nav" aria-label="Research sections">
      {sections.map(({ id, label, Icon }) =>
        <button type="button" key={id} aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>
          <Icon size={16} aria-hidden="true" /> {label}
        </button>
      )}
    </nav>
    <div className="research-content">
      {section === 'guides' && <Guides />}
      {section === 'benchmark' && <Benchmark />}
      {section === 'roadmap' && <Roadmap />}
    </div>
  </section>;
}
