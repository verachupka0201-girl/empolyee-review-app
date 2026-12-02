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
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer
    permission_classes = [IsAuthenticated]
    
class ReviewListView(generics.ListAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer 
    permission_classes = [IsAuthenticated]   
    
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
        return JsonResponse({
            "authenticated": True,
            "email": request.user.email,
            "name": request.user.first_name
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
