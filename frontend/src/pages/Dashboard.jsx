import { useEffect, useState } from "react";

function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    fetch("/api/employees/")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Не удалось загрузить сотрудников");
        }

        return response.json();
      })
      .then((data) => {
        setEmployees(data);
        setLoading(false);
      })
      .catch((error) => {
        setError(error.message);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetch("/api/reviews/")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Не удалось загрузить оценки");
        }
        return response.json();
      })
      .then((data) => {
        setReviews(data);
      })
      .catch((error) => {
        setError(error.message);
      });
  }, []);
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      {loading && <p>Загрузка сотрудников...</p>}
      {error && <p>{error}</p>}
      <h1>Список сотрудников</h1>

      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th className="border-b bg-gray-100 px-4 py-3 font-semibold">
              Имя
            </th>
            <th className="border-b bg-gray-100 px-4 py-3 font-semibold">
              Фамилия
            </th>
            <th className="border-b bg-gray-100 px-4 py-3 font-semibold">
              Должность
            </th>
            <th className="border-b bg-gray-100 px-4 py-3 font-semibold">
              Email
            </th>
          </tr>
        </thead>

        <tbody>
          {employees.map((employee) => (
            <tr
              key={employee.id}
              className="transition-colors hover:bg-blue-50"
            >
              <td className="border-b border-gray-100 px-4 py-3">
                {employee.first_name}
              </td>
              <td className="border-b border-gray-100 px-4 py-3">
                {employee.last_name}
              </td>
              <td className="border-b border-gray-100 px-4 py-3">
                {employee.position}
              </td>
              <td className="border-b border-gray-100 px-4 py-3">
                {employee.email}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2 className="text-2xl font-bold mt-8 mb-4">Оценки сотрудников</h2>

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
