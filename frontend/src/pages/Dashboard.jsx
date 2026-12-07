import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [reviews, setReviews] = useState([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const averageScores = useMemo(() => {
    if (reviews.length === 0) {
      return { soft: 0, hard: 0 };
    }

    const totalSoft = reviews.reduce(
      (sum, review) => sum + review.soft_skills_score,
      0,
    );

    const totalHard = reviews.reduce(
      (sum, review) => sum + review.hard_skills_score,
      0,
    );

    return {
      soft: (totalSoft / reviews.length).toFixed(1),
      hard: (totalHard / reviews.length).toFixed(1),
    };
  }, [reviews]);
  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      const matchesFrom = !dateFrom || review.review_date >= dateFrom;
      const matchesTo = !dateTo || review.review_date <= dateTo;
      const matchesEmployee =
        !selectedEmployee || String(review.employee) === selectedEmployee;

      return matchesFrom && matchesTo && matchesEmployee;
    });
  }, [reviews, dateFrom, dateTo, selectedEmployee]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    employee: "",
    review_date: new Date().toISOString().split("T")[0],
    soft_skills_score: 10,
    hard_skills_score: 10,
    comment: "",
  });
  const navigate = useNavigate();
  const handleEditReview = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const csrfResponse = await fetch("/api/csrf/", {
        credentials: "include",
      });
      const csrfData = await csrfResponse.json();

      const response = await fetch(`/api/reviews/${editingReview.id}/`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfData.csrfToken,
        },
        body: JSON.stringify({
          review_date: editingReview.review_date,
          soft_skills_score: Number(editingReview.soft_skills_score),
          hard_skills_score: Number(editingReview.hard_skills_score),
          comment: editingReview.comment,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error("Не удалось изменить отзыв");
      }

      setReviews((previous) =>
        previous.map((review) => (review.id === data.id ? data : review)),
      );

      setEditingReview(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Вы действительно хотите удалить этот отзыв?")) {
      return;
    }

    try {
      const csrfResponse = await fetch("/api/csrf/", {
        credentials: "include",
      });
      const csrfData = await csrfResponse.json();

      const response = await fetch(`/api/reviews/${reviewId}/`, {
        method: "DELETE",
        credentials: "include",
        headers: {
          "X-CSRFToken": csrfData.csrfToken,
        },
      });

      if (!response.ok) {
        throw new Error("Не удалось удалить отзыв");
      }

      setReviews((previous) =>
        previous.filter((review) => review.id !== reviewId),
      );
    } catch (err) {
      setError(err.message);
    }
  };
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const csrfResponse = await fetch("/api/csrf/", {
        credentials: "include",
      });
      const csrfData = await csrfResponse.json();

      const response = await fetch("/api/reviews/", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfData.csrfToken,
        },
        body: JSON.stringify({
          ...formData,
          employee: Number(formData.employee),
          soft_skills_score: Number(formData.soft_skills_score),
          hard_skills_score: Number(formData.hard_skills_score),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Не удалось сохранить отзыв");
      }

      setReviews((previous) => [...previous, data]);
      setShowForm(false);
      setFormData({
        employee: "",
        review_date: new Date().toISOString().split("T")[0],
        soft_skills_score: 10,
        hard_skills_score: 10,
        comment: "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  const handleLogout = async () => {
    try {
      const csrfResponse = await fetch("/api/csrf/", {
        credentials: "include",
      });

      const csrfData = await csrfResponse.json();

      const response = await fetch("/api/logout/", {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRFToken": csrfData.csrfToken,
        },
      });

      if (!response.ok) {
        throw new Error("Не удалось выйти из аккаунта");
      }

      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const authResponse = await fetch("/api/me/", {
          credentials: "include",
        });

        if (authResponse.status === 401) {
          navigate("/", { replace: true });
          return;
        }

        if (!authResponse.ok) {
          throw new Error("Не удалось проверить авторизацию");
        }

        const userData = await authResponse.json();
        setCurrentUser(userData);

        const [employeesResponse, reviewsResponse] = await Promise.all([
          fetch("/api/employees/", { credentials: "include" }),
          fetch("/api/reviews/", { credentials: "include" }),
        ]);

        if (!employeesResponse.ok || !reviewsResponse.ok) {
          throw new Error("Не удалось загрузить данные");
        }

        const employeesData = await employeesResponse.json();
        const reviewsData = await reviewsResponse.json();

        setEmployees(employeesData);
        setReviews(reviewsData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  if (loading) {
    return <p className="p-6">Загрузка...</p>;
  }

  if (error) {
    return <p className="p-6 text-red-600">{error}</p>;
  }

  return (
    <div className="p-6">
      <div className="mb-8 flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5">
          <h1 className="text-2xl font-bold text-blue-700 sm:text-3xl">
            Система управления оценками
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Поиск сотрудников..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
            />

            <button
              onClick={handleLogout}
              className="rounded-lg bg-red-600 px-5 py-2.5 font-medium text-white transition hover:bg-red-700"
            >
              Выйти
            </button>
          </div>
        </header>

        <div className="flex flex-wrap gap-4">
          <div className="flex min-w-[220px] flex-1 flex-col gap-1 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Средняя оценка Soft Skills</p>
            <p className="text-3xl font-bold text-green-600">
              {averageScores.soft}/10
            </p>
          </div>

          <div className="flex min-w-[220px] flex-1 flex-col gap-1 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Средняя оценка Hard Skills</p>
            <p className="text-3xl font-bold text-blue-600">
              {averageScores.hard}/10
            </p>
          </div>
        </div>
      </div>
      <h2 className="text-2xl font-bold text-blue-900">Сотрудники</h2>
      <div className="flex flex-wrap gap-4">
        {employees
          .filter((employee) => {
            const search = searchTerm.toLowerCase();
            return (
              employee.first_name.toLowerCase().includes(search) ||
              employee.last_name.toLowerCase().includes(search) ||
              employee.position.toLowerCase().includes(search)
            );
          })
          .map((employee) => (
            <div
              key={employee.id}
              className="flex min-w-[260px] flex-1 flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-lg font-semibold text-blue-700">
                  {employee.first_name[0]}
                  {employee.last_name[0]}
                </div>

                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900">
                    {employee.first_name} {employee.last_name}
                  </h3>
                  <p className="text-sm text-gray-500">{employee.position}</p>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-3 text-sm text-gray-600">
                {employee.email}
              </div>
            </div>
          ))}
      </div>

      <div className="flex justify-between items-center mt-8 mb-4">
        <h2 className="text-2xl font-bold text-blue-900">Оценки сотрудников</h2>

        {(currentUser?.role === "admin" || currentUser?.role === "manager") && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700"
          >
            {showForm ? "Отмена" : "Добавить отзыв"}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleReviewSubmit}
          className="mb-8 flex flex-col gap-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-xl font-bold text-blue-900">Новая оценка</h3>
          </div>

          <div className="flex flex-wrap gap-5">
            <div className="flex min-w-[240px] flex-1 flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">
                Сотрудник
              </label>
              <select
                required
                value={formData.employee}
                onChange={(e) =>
                  setFormData({ ...formData, employee: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Выберите сотрудника</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.first_name} {employee.last_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex min-w-[240px] flex-1 flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">
                Дата оценки
              </label>
              <input
                type="date"
                required
                value={formData.review_date}
                onChange={(e) =>
                  setFormData({ ...formData, review_date: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <div className="flex min-w-[240px] flex-1 flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">
                Soft Skills (1–10)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                required
                value={formData.soft_skills_score}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    soft_skills_score: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex min-w-[240px] flex-1 flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">
                Hard Skills (1–10)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                required
                value={formData.hard_skills_score}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    hard_skills_score: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
              Комментарий
            </label>
            <textarea
              value={formData.comment}
              onChange={(e) =>
                setFormData({ ...formData, comment: e.target.value })
              }
              rows="3"
              placeholder="Добавьте комментарий к оценке..."
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-6 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Сохранение..." : "Сохранить отзыв"}
            </button>
          </div>
        </form>
      )}

      {editingReview && (
        <form
          onSubmit={handleEditReview}
          className="mb-6 rounded-xl border border-blue-100 bg-white p-6 shadow-sm space-y-5"
        >
          <h3 className="text-xl font-bold text-blue-900">
            Редактировать отзыв
          </h3>

          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[220px]">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Дата оценки
              </label>
              <input
                type="date"
                required
                value={editingReview.review_date}
                onChange={(e) =>
                  setEditingReview({
                    ...editingReview,
                    review_date: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex-1 min-w-[220px]">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Soft Skills
              </label>
              <input
                type="number"
                min="1"
                max="10"
                required
                value={editingReview.soft_skills_score}
                onChange={(e) =>
                  setEditingReview({
                    ...editingReview,
                    soft_skills_score: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex-1 min-w-[220px]">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Hard Skills
              </label>
              <input
                type="number"
                min="1"
                max="10"
                required
                value={editingReview.hard_skills_score}
                onChange={(e) =>
                  setEditingReview({
                    ...editingReview,
                    hard_skills_score: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Комментарий
            </label>
            <textarea
              value={editingReview.comment}
              onChange={(e) =>
                setEditingReview({
                  ...editingReview,
                  comment: e.target.value,
                })
              }
              rows="3"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Сохранение..." : "Сохранить изменения"}
            </button>

            <button
              type="button"
              onClick={() => setEditingReview(null)}
              className="rounded-lg bg-gray-100 px-5 py-2 font-medium text-gray-700 transition hover:bg-gray-200"
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      <div className="mb-5 flex flex-wrap items-end gap-4 rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex flex-col gap-2">
          <label>Дата с</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-gray-300 p-2"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label>Дата по</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-gray-300 p-2"
          />
        </div>
        <div className="flex min-w-[200px] flex-col gap-2">
          <label>Сотрудник</label>
          <select
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
            className="rounded-lg border border-gray-300 p-2"
          >
            <option value="">Все сотрудники</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.first_name} {employee.last_name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setDateFrom("");
            setDateTo("");
            setSelectedEmployee("");
          }}
          className="rounded-lg bg-gray-100 px-4 py-2 hover:bg-gray-200"
        >
          Сбросить
        </button>
      </div>

      <div className="flex flex-wrap gap-4">
        {filteredReviews.map((review) => {
          const employee = employees.find(
            (item) => item.id === review.employee,
          );

          return (
            <div
              key={review.id}
              className="flex min-w-[280px] flex-1 flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {employee
                      ? `${employee.first_name} ${employee.last_name}`
                      : `Сотрудник №${review.employee}`}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Дата оценки: {review.review_date}
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                  Отзыв
                </span>
              </div>

              <div className="flex flex-wrap gap-3">
                <div className="flex-1 rounded-lg bg-green-50 p-3">
                  <p className="text-xs font-medium text-green-700">
                    Soft Skills
                  </p>
                  <p className="mt-1 text-2xl font-bold text-green-800">
                    {review.soft_skills_score}
                    <span className="text-sm font-medium text-green-600">
                      /10
                    </span>
                  </p>
                </div>

                <div className="flex-1 rounded-lg bg-blue-50 p-3">
                  <p className="text-xs font-medium text-blue-700">
                    Hard Skills
                  </p>
                  <p className="mt-1 text-2xl font-bold text-blue-800">
                    {review.hard_skills_score}
                    <span className="text-sm font-medium text-blue-600">
                      /10
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex-1 border-t border-gray-100 pt-3">
                <p className="mb-2 text-sm font-semibold text-gray-700">
                  Комментарий
                </p>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-600">
                  {review.comment || "Комментарий отсутствует"}
                </p>
              </div>

              {(currentUser?.role === "admin" ||
                currentUser?.role === "manager") && (
                <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                  <button
                    onClick={() =>
                      setEditingReview({
                        ...review,
                        soft_skills_score: String(review.soft_skills_score),
                        hard_skills_score: String(review.hard_skills_score),
                      })
                    }
                    className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-600"
                  >
                    Редактировать
                  </button>

                  <button
                    onClick={() => handleDeleteReview(review.id)}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                  >
                    Удалить
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Dashboard;
