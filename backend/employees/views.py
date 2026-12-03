from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from .models import Employee, Review
from .serializers import EmployeeSerializer, ReviewSerializer
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect
from django.views.decorators.http import require_POST
from django.middleware.csrf import get_token
import json

class EmployeeListView(generics.ListAPIView):
    serializer_class = EmployeeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser:
            return Employee.objects.all()

        try:
            employee = user.employee_profile
        except Employee.DoesNotExist:
            return Employee.objects.none()

        if employee.role == "admin":
            return Employee.objects.all()

        if employee.role == "manager":
            return Employee.objects.filter(manager=employee) | Employee.objects.filter(id=employee.id)

        return Employee.objects.filter(id=employee.id)
    
class ReviewListView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]
    def perform_create(self, serializer):
        user = self.request.user

        try:
            reviewer = user.employee_profile
        except Employee.DoesNotExist:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Профиль сотрудника не найден")

        employee = serializer.validated_data["employee"]

        if reviewer.role == "employee":
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("У вас нет прав для создания отзывов")

        if reviewer.role == "manager" and employee.manager_id != reviewer.id:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Можно оценивать только сотрудников своей команды")

        serializer.save(reviewer=reviewer)
    def get_queryset(self):
        user = self.request.user

        if user.is_superuser:
            return Review.objects.all()

        try:
            employee = user.employee_profile
        except Employee.DoesNotExist:
            return Review.objects.none()

        if employee.role == "admin":
            return Review.objects.all()

        if employee.role == "manager":
            return Review.objects.filter(employee__manager=employee) | Review.objects.filter(employee=employee)

        return Review.objects.filter(employee=employee)


class ReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser:
            return Review.objects.all()

        try:
            employee = user.employee_profile
        except Employee.DoesNotExist:
            return Review.objects.none()

        if employee.role == "admin":
            return Review.objects.all()

        if employee.role == "manager":
            return Review.objects.filter(
                employee__manager=employee
            ) | Review.objects.filter(employee=employee)

        return Review.objects.none()

    def perform_update(self, serializer):
        user = self.request.user

        if user.is_superuser:
            serializer.save()
            return

        try:
            employee = user.employee_profile
        except Employee.DoesNotExist:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Профиль сотрудника не найден")

        if employee.role not in ["admin", "manager"]:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("У вас нет прав для редактирования отзывов")

        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        
        if user.is_superuser:
            instance.delete()
            return
        
        try:
            employee = user.employee_profile
        
        except Employee.DoesNotExist:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Профиль сотрудника не найден")
        
        if employee.role not in ["admin", "manager"]:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("У вам нет прав для удаления отзывов")    

        instance.delete()    
@ensure_csrf_cookie
def csrf_token_view(request):
    return JsonResponse({
        "csrfToken": get_token(request)
    })    
    
@csrf_protect
@require_POST
def register_view(request):
    try:
        data = json.loads(request.body)

        name = data.get("name", "").strip()
        email = data.get("email", "").strip().lower()
        password = data.get("password", "")

        if not name or not email or not password:
            return JsonResponse(
                {"error": "Заполните все поля"},
                status=400
            )

        if User.objects.filter(username=email).exists():
            return JsonResponse(
                {"error": "Пользователь с таким email уже существует"},
                status=400
            )

        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=name
        )

        Employee.objects.create(
            user=user,
            first_name=name,
            last_name="",
            position="Сотрудник",
            email=email,
            role="employee"
        )

        return JsonResponse(
            {"message": "Регистрация успешна"},
            status=201
        )

    except json.JSONDecodeError:
        return JsonResponse(
            {"error": "Некорректные данные"},
            status=400
        )    
        

@csrf_protect
@require_POST
def login_view(request):
    try:
        data = json.loads(request.body)

        email = data.get("email", "").strip().lower()
        password = data.get("password", "")

        if not email or not password:
            return JsonResponse(
                {"error": "Введите email и пароль"},
                status=400
            )

        user = authenticate(
            request,
            username=email,
            password=password
        )

        if user is None:
            return JsonResponse(
                {"error": "Неверный email или пароль"},
                status=401
            )

        login(request, user)

        return JsonResponse({
            "message": "Вход выполнен успешно",
            "email": user.email,
            "name": user.first_name
        })

    except json.JSONDecodeError:
        return JsonResponse(
            {"error": "Некорректные данные"},
            status=400
        )


def current_user_view(request):
    if request.user.is_authenticated:
        try:
            employee = request.user.employee_profile
            role = employee.role
        except Employee.DoesNotExist:
            role = "employee"    
        return JsonResponse({
            "authenticated": True,
            "email": request.user.email,
            "name": request.user.first_name,
            "role": role
        })

    return JsonResponse({
        "authenticated": False
    }, status=401)
 

@csrf_protect
@require_POST
def logout_view(request):
    logout(request)

    return JsonResponse({
        "message": "Выход выполнен успешно"
    })
     

# Create your views here.
