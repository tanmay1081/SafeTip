import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch, setOfficerSession } from "../api";

export default function OfficerLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "officer@safetip.gov.in",
    password: "Officer@123"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify(form)
      });

      setOfficerSession(data.token, data.officer);
      navigate("/officer/dashboard");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid place-items-center px-4">
      <section className="panel w-full max-w-lg p-6 sm:p-8">
        <p className="text-accent-400 uppercase text-xs tracking-[0.3em]">Officer Access</p>
        <h1 className="text-3xl font-semibold mt-2">Investigation Dashboard Login</h1>

        <form onSubmit={onSubmit} className="space-y-4 mt-6">
          <div>
            <label className="label" htmlFor="email">Official Email</label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              value={form.email}
              onChange={onChange}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              value={form.password}
              onChange={onChange}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          {error && <p className="text-sm text-red-300">{error}</p>}
        </form>

        <Link to="/" className="text-sm text-slate-400 mt-4 inline-block hover:text-accent-400">
          Back to citizen portal
        </Link>
      </section>
    </main>
  );
}
