import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const [employees, setEmployees] = useState([]);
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
  const navigate = useNavigate();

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
            {employees.map((employee) => (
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

      <h2 className="text-2xl font-bold text-blue-900 mt-8 mb-4">
        Оценки сотрудников
      </h2>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-100">
              <th className="px-4 py-3">Сотрудник</th>
              <th className="px-4 py-3">Дата</th>
              <th className="px-4 py-3">Soft Skills</th>
              <th className="px-4 py-3">Hard Skills</th>
              <th className="px-4 py-3">Комментарий</th>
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
