
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const csrfResponse = await fetch("/api/csrf/", {
        credentials: "include",
      });

      if (!csrfResponse.ok) {
        throw new Error("Не удалось получить CSRF-токен");
      }

      const csrfData = await csrfResponse.json();

      const response = await fetch("/api/login/", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfData.csrfToken,
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ошибка входа");
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Не удалось выполнить вход");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg space-y-4"
      >
        <h1 className="text-3xl font-bold text-blue-900">
          Вход в систему
        </h1>

        <p>Employee Review Tracker</p>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Электронная почта
          </label>
          <input
            type="email"
            placeholder="Введите email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Пароль
          </label>
          <input
            type="password"
            placeholder="Введите пароль"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-900 text-white py-3 rounded-lg font-medium hover:bg-blue-800 transition-colors disabled:opacity-50"
        >
          {loading ? "Выполняется вход..." : "Войти"}
        </button>
      </form>
    </div>
  );
}

export default Login;
