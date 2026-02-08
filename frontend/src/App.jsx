import { useMemo, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:5000';

const defaultForm = {
  location_type: 'public',
  face_visible: true,
  object: 'none',
  duration_minutes: 2,
  lighting: 'normal'
};

const checks = [
  'Identity verbally confirmed',
  'Official ID requested + verified',
  'Object visually validated',
  'Nearby camera context cross-checked'
];

function RiskMeter({ score = 0 }) {
  const color = score >= 0.65 ? '#ff5470' : score >= 0.35 ? '#ffbb5c' : '#26d39d';
  return (
    <div className="risk-meter">
      <div className="risk-track">
        <div className="risk-fill" style={{ width: `${Math.round(score * 100)}%`, background: color }} />
      </div>
      <p>{Math.round(score * 100)}% risk confidence to escalate</p>
    </div>
  );
}

export default function App() {
  const [alertInput, setAlertInput] = useState(defaultForm);
  const [alertResult, setAlertResult] = useState(null);
  const [auditData, setAuditData] = useState(null);
  const [decision, setDecision] = useState('monitor');
  const [officerNote, setOfficerNote] = useState('');
  const [challengeReason, setChallengeReason] = useState('');
  const [checkedItems, setCheckedItems] = useState([]);
  const [outcome, setOutcome] = useState('harmless');
  const [outcomeNote, setOutcomeNote] = useState('');
  const [status, setStatus] = useState('System ready.');

  const checksCompleted = useMemo(() => checkedItems.length === checks.length, [checkedItems]);

  const updateForm = (field, value) => setAlertInput((prev) => ({ ...prev, [field]: value }));

  const post = async (path, body) => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errorBody = await res.text();
      throw new Error(errorBody || `Request failed: ${res.status}`);
    }
    return res.json();
  };

  const generateAlert = async () => {
    try {
      setStatus('Analyzing scene with explainable AI...');
      const data = await post('/analyze_alert', alertInput);
      setAlertResult(data);
      setStatus(`Alert generated: ${data.alert_id}`);
    } catch (error) {
      setStatus(`Error: ${error.message}`);
    }
  };

  const sendDecision = async () => {
    if (!alertResult?.alert_id) return;
    try {
      await post('/submit_decision', {
        alert_id: alertResult.alert_id,
        decision,
        officer_note: officerNote
      });
      setStatus('Human decision recorded.');
    } catch (error) {
      setStatus(`Decision failed: ${error.message}`);
    }
  };

  const challengeAI = async () => {
    if (!alertResult?.alert_id || !challengeReason.trim()) return;
    try {
      await post('/challenge_ai', {
        alert_id: alertResult.alert_id,
        reason: challengeReason,
        ai_score: alertResult.ai_output.risk_score
      });
      setChallengeReason('');
      setStatus('Challenge logged for accountability.');
    } catch (error) {
      setStatus(`Challenge failed: ${error.message}`);
    }
  };

  const requestPermission = async () => {
    if (!alertResult) return;
    try {
      const data = await post('/request_action_permission', {
        checks_completed: checksCompleted,
        confidence: alertResult.ai_output.confidence
      });
      setStatus(data.allowed ? 'Action permitted ✅' : `Permission denied: ${data.reason}`);
    } catch (error) {
      setStatus(`Permission failed: ${error.message}`);
    }
  };

  const submitOutcome = async () => {
    if (!alertResult) return;
    try {
      await post('/submit_outcome', {
        alert_id: alertResult.alert_id,
        outcome,
        notes: outcomeNote
      });
      setStatus('Ground-truth outcome submitted.');
    } catch (error) {
      setStatus(`Outcome failed: ${error.message}`);
    }
  };

  const fetchAudit = async () => {
    if (!alertResult?.alert_id) return;
    try {
      const res = await fetch(`${API_BASE}/audit/${alertResult.alert_id}`);
      const data = await res.json();
      setAuditData(data);
      setStatus('Audit trail refreshed.');
    } catch (error) {
      setStatus(`Audit fetch failed: ${error.message}`);
    }
  };

  const toggleCheck = (item) => {
    setCheckedItems((prev) => (prev.includes(item) ? prev.filter((v) => v !== item) : [...prev, item]));
  };

  return (
    <div className="shell">
      <header>
        <h1>TrustAI Command Console</h1>
        <p>Explainable, accountable AI decision support for high-stakes public safety operations.</p>
      </header>

      <main className="grid">
        <section className="card">
          <h2>1) Live Scene Intake</h2>
          <div className="form-grid">
            <label>Location
              <select value={alertInput.location_type} onChange={(e) => updateForm('location_type', e.target.value)}>
                <option value="public">Public Zone</option>
                <option value="restricted">Restricted Zone</option>
              </select>
            </label>
            <label>Face Visibility
              <select value={String(alertInput.face_visible)} onChange={(e) => updateForm('face_visible', e.target.value === 'true')}>
                <option value="true">Visible</option>
                <option value="false">Concealed</option>
              </select>
            </label>
            <label>Object
              <select value={alertInput.object} onChange={(e) => updateForm('object', e.target.value)}>
                <option value="none">None</option>
                <option value="bag">Bag</option>
                <option value="metal">Metallic Object</option>
              </select>
            </label>
            <label>Lighting
              <select value={alertInput.lighting} onChange={(e) => updateForm('lighting', e.target.value)}>
                <option value="normal">Normal</option>
                <option value="low">Low Light</option>
              </select>
            </label>
            <label>Duration in Minutes
              <input type="number" min="0" value={alertInput.duration_minutes} onChange={(e) => updateForm('duration_minutes', Number(e.target.value))} />
            </label>
          </div>
          <button onClick={generateAlert}>Generate Explainable Alert</button>
        </section>

        <section className="card">
          <h2>2) Explainable AI Output</h2>
          {alertResult ? (
            <>
              <p className="mono">Alert ID: {alertResult.alert_id}</p>
              <RiskMeter score={alertResult.ai_output.risk_score} />
              <p>Model confidence: <strong>{Math.round(alertResult.ai_output.confidence * 100)}%</strong></p>
              <ul>
                {alertResult.ai_output.explanation.map((item) => <li key={item}>{item}</li>)}
              </ul>
              {alertResult.ai_output.counterfactual && <p className="counterfactual">Counterfactual: {alertResult.ai_output.counterfactual}</p>}
            </>
          ) : <p>Run analysis to view transparent risk reasoning.</p>}
        </section>

        <section className="card">
          <h2>3) Human Override + Decision</h2>
          <label>Decision
            <select value={decision} onChange={(e) => setDecision(e.target.value)}>
              <option value="monitor">Monitor</option>
              <option value="intervene">Intervene</option>
              <option value="ignore">Ignore</option>
            </select>
          </label>
          <label>Officer note
            <textarea rows="3" value={officerNote} onChange={(e) => setOfficerNote(e.target.value)} placeholder="Context, observations, legal basis..." />
          </label>
          <button onClick={sendDecision}>Record Human Decision</button>
          <hr />
          <label>Challenge AI Explanation
            <textarea rows="2" value={challengeReason} onChange={(e) => setChallengeReason(e.target.value)} placeholder="Why does this alert seem misleading?" />
          </label>
          <button className="secondary" onClick={challengeAI}>Log AI Challenge</button>
        </section>

        <section className="card">
          <h2>4) Verification Protocol</h2>
          <p>Action permission unlocks only after verification checklist and minimum confidence.</p>
          {checks.map((item) => (
            <label key={item} className="check-row">
              <input type="checkbox" checked={checkedItems.includes(item)} onChange={() => toggleCheck(item)} />
              {item}
            </label>
          ))}
          <button onClick={requestPermission}>Request Action Permission</button>
        </section>

        <section className="card">
          <h2>5) Post-Incident Learning Loop</h2>
          <label>Ground Truth Outcome
            <select value={outcome} onChange={(e) => setOutcome(e.target.value)}>
              <option value="harmless">Harmless</option>
              <option value="threat">Threat Confirmed</option>
            </select>
          </label>
          <label>Outcome Notes
            <textarea rows="2" value={outcomeNote} onChange={(e) => setOutcomeNote(e.target.value)} placeholder="What really happened?" />
          </label>
          <button onClick={submitOutcome}>Submit Outcome</button>
        </section>

        <section className="card">
          <h2>6) Accountability Audit Trail</h2>
          <button onClick={fetchAudit}>Fetch Audit for Current Alert</button>
          <pre>{auditData ? JSON.stringify(auditData, null, 2) : 'No audit loaded yet.'}</pre>
        </section>
      </main>

      <footer>
        <span className="status-dot" />
        {status}
      </footer>
    </div>
  );
}
