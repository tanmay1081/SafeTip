import { useEffect, useMemo, useState } from "react";
import { apiFetch, getCitizenToken, setCitizenToken } from "../api";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal"
];

const SUBSTANCE_TYPES = [
  "Heroin/Brown Sugar",
  "Yaba/Methamphetamine",
  "Synthetic Cannabinoids",
  "Pharmaceutical Diversion",
  "Unknown"
];

const ACTIVITY_TYPES = [
  "Street dealing",
  "Storage/warehouse",
  "Transportation",
  "Production",
  "Unknown"
];

function computeActionability(form) {
  let score = 20;

  if (form.description.trim().length > 120) {
    score += 20;
  } else if (form.description.trim().length > 60) {
    score += 10;
  }

  if (form.district.trim().length > 2) {
    score += 15;
  }

  if (form.state) {
    score += 10;
  }

  if (form.substanceType && form.substanceType !== "Unknown") {
    score += 10;
  }

  if (form.activityType && form.activityType !== "Unknown") {
    score += 10;
  }

  if (form.observedAt) {
    score += 12;
  }

  if (form.vehicleDescription.trim().length > 3) {
    score += 8;
  }

  return Math.max(0, Math.min(100, score));
}

function getScoreLabel(score) {
  if (score < 30) return "Low actionability";
  if (score < 55) return "Moderate actionability";
  if (score < 80) return "High actionability";
  return "Very High actionability";
}

function ShieldIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2L4 5.2V11.8C4 17.1 7.4 21.8 12 23C16.6 21.8 20 17.1 20 11.8V5.2L12 2Z" stroke="#00c896" strokeWidth="1.6" />
      <path d="M9 12.2L11 14.2L15.2 10" stroke="#00c896" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CitizenPortal() {
  const [token, setTokenState] = useState(getCitizenToken());
  const [loadingToken, setLoadingToken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [submission, setSubmission] = useState(null);

  const [form, setForm] = useState({
    district: "",
    state: "Punjab",
    substanceType: "Unknown",
    activityType: "Unknown",
    observedAt: "",
    description: "",
    vehicleDescription: ""
  });

  const score = useMemo(() => computeActionability(form), [form]);
  const scoreLabel = useMemo(() => getScoreLabel(score), [score]);

  const ensureToken = async () => {
    if (token) {
      return token;
    }

    setLoadingToken(true);
    try {
      const data = await apiFetch("/tips/token");
      setCitizenToken(data.token);
      setTokenState(data.token);
      return data.token;
    } catch (error) {
      setMessage(error.message);
      return null;
    } finally {
      setLoadingToken(false);
    }
  };

  useEffect(() => {
    ensureToken();
  }, []);

  useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const copyToken = async () => {
    if (!token) {
      return;
    }

    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
    } catch {
      setMessage("Could not copy automatically. Please copy manually.");
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const readyToken = token || (await ensureToken());
    if (!readyToken) {
      setMessage("Token not ready yet. Please try again in a few seconds.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const zone = `${form.state} - ${form.district.trim() || "Unspecified District"}`;
      const timeWindowText = form.observedAt
        ? new Date(form.observedAt).toLocaleString("en-IN", { hour12: true })
        : "Unknown";

      const payloadDescription = [
        `Activity Type: ${form.activityType}`,
        form.description.trim()
      ].join("\n");

      const data = await apiFetch("/tips/submit", {
        method: "POST",
        body: JSON.stringify({
          token: readyToken,
          zone,
          content: payloadDescription,
          locationText: `${form.district.trim()}, ${form.state}`,
          substanceType: form.substanceType,
          timeWindowText,
          vehicleDescription: form.vehicleDescription,
          personDescription: ""
        })
      });

      setSubmission({
        reference: data.tip.id,
        score: data.tip.actionability_score
      });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submission) {
    return (
      <main className="min-h-screen px-4 py-10">
        <div className="mx-auto max-w-[560px] panel p-6 sm:p-7">
          <h1 className="text-2xl font-semibold text-slate-100">Tip submitted successfully</h1>
          <p className="text-sm text-slate-300 mt-3">
            Confirmation recorded. Keep your reporter ID to submit follow-up intelligence.
          </p>
          <div className="mt-5 rounded-md border border-base-600 bg-base-800 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-400">Tip reference number</p>
            <p className="mt-1 text-accent-400 font-mono">{submission.reference}</p>
            <p className="mt-2 text-xs text-slate-400">Actionability score at submission: {submission.score}</p>
          </div>
          <div className="mt-4 rounded-md border border-accent-500/30 bg-base-800 p-4 text-sm text-slate-300">
            Save your reporter ID securely. It helps you provide additional anonymous context later.
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen py-8 px-4">
      <div className="mx-auto max-w-[560px] space-y-5">
        <header className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-slate-100 font-semibold">
              <ShieldIcon />
              <span>SafeTip</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Anonymous. Encrypted. Secure.</p>
          </div>
          <span className="badge">Your identity is never recorded</span>
        </header>

        <section className="panel p-5">
          <div className="rounded-md border border-accent-500/25 bg-base-800 px-3 py-2.5 text-sm text-slate-300">
            <p>SafeTip stores only an anonymous reporter hash and encrypted content.</p>
            <p>No name, phone number, or login is required to submit intelligence.</p>
          </div>

          <div className="mt-4">
            <label className="label">Anonymous Reporter ID</label>
            <div className="rounded-md border border-base-600 bg-base-800 px-3 py-2.5 flex items-center justify-between gap-3">
              <span className="font-mono text-sm text-accent-400 break-all">{token || "Generating..."}</span>
              <button
                type="button"
                onClick={copyToken}
                disabled={!token}
                className="rounded-md border border-base-600 px-3 py-1.5 text-xs text-slate-200 hover:border-accent-500"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4 mt-5">
            <div>
              <label className="label" htmlFor="district">District/Area</label>
              <input
                id="district"
                name="district"
                value={form.district}
                onChange={onChange}
                className="input"
                placeholder="e.g. Amritsar, Imphal East"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="state">State</label>
              <select id="state" name="state" value={form.state} onChange={onChange} className="input" required>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="substanceType">Substance Type</label>
              <select
                id="substanceType"
                name="substanceType"
                value={form.substanceType}
                onChange={onChange}
                className="input"
              >
                {SUBSTANCE_TYPES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="activityType">Activity Type</label>
              <select
                id="activityType"
                name="activityType"
                value={form.activityType}
                onChange={onChange}
                className="input"
              >
                {ACTIVITY_TYPES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="observedAt">Date/Time of Observation</label>
              <input
                id="observedAt"
                name="observedAt"
                type="datetime-local"
                value={form.observedAt}
                onChange={onChange}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={onChange}
                className="input min-h-36"
                rows={6}
                maxLength={1500}
                placeholder="Include verifiable details: exact timing pattern, vehicle type/number, handoff points, repeated persons, nearby landmarks."
                required
              />
              <p className="mt-1 text-xs text-slate-400 text-right">{form.description.length}/1500</p>
            </div>

            <div>
              <label className="label" htmlFor="vehicleDescription">Optional: Vehicle Description</label>
              <input
                id="vehicleDescription"
                name="vehicleDescription"
                value={form.vehicleDescription}
                onChange={onChange}
                className="input"
                placeholder="e.g. White Bolero, PB02 registration"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Actionability Score</span>
                <span className="text-accent-400 font-medium">{score}/100</span>
              </div>
              <div className="mt-2 h-2 w-full rounded bg-base-800 border border-base-700 overflow-hidden">
                <div className="h-full bg-accent-500" style={{ width: `${score}%` }} />
              </div>
              <p className="text-xs text-slate-400 mt-2">{scoreLabel}</p>
            </div>

            <div>
              <button type="submit" disabled={submitting || loadingToken} className="btn-primary w-full">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M7 10V8C7 5.2 9.2 3 12 3C14.8 3 17 5.2 17 8V10" stroke="#0a0a0f" strokeWidth="1.8" strokeLinecap="round" />
                  <rect x="5" y="10" width="14" height="10" rx="2" stroke="#0a0a0f" strokeWidth="1.8" />
                </svg>
                {submitting ? "Submitting..." : "Submit Encrypted Tip"}
              </button>
            </div>

            {message && <p className="text-sm text-danger">{message}</p>}
          </form>
        </section>
      </div>
    </main>
  );
}
