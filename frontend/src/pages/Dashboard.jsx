import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [reviews, setReviews] = useState([]);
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
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-blue-900">Список сотрудников</h1>
        <input
          type="text"
          placeholder="Поиск по имени, фамилии или должности..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="border rounded-lg px-4 py-2 w-80"
        />
        <div className="mb-6 flex gap-6">
          <p>
            Средняя оценка Soft Skills: <strong>{averageScores.soft}</strong>
          </p>
          <p>
            Средняя оценка Hard Skills: <strong>{averageScores.hard}</strong>
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-red-600 text-white px-5 py-2 rounded-lg hover:bg-red-700 transition-colors"
        >
          Выйти
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              <th className="border-b bg-gray-100 px-4 py-3">Имя</th>
              <th className="border-b bg-gray-100 px-4 py-3">Фамилия</th>
              <th className="border-b bg-gray-100 px-4 py-3">Должность</th>
              <th className="border-b bg-gray-100 px-4 py-3">Email</th>
            </tr>
          </thead>

          <tbody>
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
                <tr key={employee.id} className="hover:bg-blue-50">
                  <td className="border-b px-4 py-3">{employee.first_name}</td>
                  <td className="border-b px-4 py-3">{employee.last_name}</td>
                  <td className="border-b px-4 py-3">{employee.position}</td>
                  <td className="border-b px-4 py-3">{employee.email}</td>
                </tr>
              ))}
          </tbody>
        </table>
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
          className="mb-6 p-6 border rounded-lg bg-white space-y-4"
        >
          <div>
            <label className="block mb-1">Сотрудник</label>
            <select
              required
              value={formData.employee}
              onChange={(e) =>
                setFormData({ ...formData, employee: e.target.value })
              }
              className="w-full border rounded p-2"
            >
              <option value="">Выберите сотрудника</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.first_name} {employee.last_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-1">Дата оценки</label>
            <input
              type="date"
              required
              value={formData.review_date}
              onChange={(e) =>
                setFormData({ ...formData, review_date: e.target.value })
              }
              className="w-full border rounded p-2"
            />
          </div>

          <div>
            <label className="block mb-1">Soft Skills (1–10)</label>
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
              className="w-full border rounded p-2"
            />
          </div>

          <div>
            <label className="block mb-1">Hard Skills (1–10)</label>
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
              className="w-full border rounded p-2"
            />
          </div>

          <div>
            <label className="block mb-1">Комментарий</label>
            <textarea
              value={formData.comment}
              onChange={(e) =>
                setFormData({ ...formData, comment: e.target.value })
              }
              className="w-full border rounded p-2"
              rows="3"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? "Сохранение..." : "Сохранить отзыв"}
          </button>
        </form>
      )}
      {editingReview && (
        <form
          onSubmit={handleEditReview}
          className="mb-6 p-6 border rounded-lg bg-white space-y-4"
        >
          <h3 className="text-xl font-bold">Редактировать отзыв</h3>

          <div>
            <label className="block mb-1">Дата оценки</label>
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
              className="w-full border rounded p-2"
            />
          </div>

          <div>
            <label className="block mb-1">Soft Skills</label>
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
              className="w-full border rounded p-2"
            />
          </div>

          <div>
            <label className="block mb-1">Hard Skills</label>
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
              className="w-full border rounded p-2"
            />
          </div>

          <div>
            <label className="block mb-1">Комментарий</label>
            <textarea
              value={editingReview.comment}
              onChange={(e) =>
                setEditingReview({
                  ...editingReview,
                  comment: e.target.value,
                })
              }
              className="w-full border rounded p-2"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-green-600 text-white px-5 py-2 rounded-lg"
          >
            {saving ? "Сохранение..." : "Сохранить изменения"}
          </button>

          <button
            type="button"
            onClick={() => setEditingReview(null)}
            className="ml-3 bg-gray-300 px-5 py-2 rounded-lg"
          >
            Отмена
          </button>
        </form>
      )}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-100">
              <th className="px-4 py-3">Сотрудник</th>
              <th className="px-4 py-3">Дата</th>
              <th className="px-4 py-3">Soft Skills</th>
              <th className="px-4 py-3">Hard Skills</th>
              <th className="px-4 py-3">Комментарий</th>
              <th className="px-4 py-3">Действия</th>
            </tr>
          </thead>

          <tbody>
            {reviews.map((review) => {
              const employee = employees.find(
                (item) => item.id === review.employee,
              );

              return (
                <tr key={review.id} className="border-t hover:bg-blue-50">
                  <td className="px-4 py-3">
                    {employee
                      ? `${employee.first_name} ${employee.last_name}`
                      : `Сотрудник №${review.employee}`}
                  </td>
                  <td className="px-4 py-3">{review.review_date}</td>
                  <td className="px-4 py-3">{review.soft_skills_score}/10</td>
                  <td className="px-4 py-3">{review.hard_skills_score}/10</td>
                  <td className="px-4 py-3">{review.comment}</td>
                  <td className="px-4 py-3">
                    {(currentUser?.role === "admin" ||
                      currentUser?.role === "manager") && (
                      <button
                        onClick={() =>
                          setEditingReview({
                            ...review,
                            soft_skills_score: String(review.soft_skills_score),
                            hard_skills_score: String(review.hard_skills_score),
                          })
                        }
                        className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600"
                      >
                        Редактировать
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteReview(review.id)}
                      className="ml-2 bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Dashboard;
