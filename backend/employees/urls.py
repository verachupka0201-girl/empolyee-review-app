from django.urls import path
from .views import (
    EmployeeListView,
    ReviewListView,
    ReviewDetailView,
    csrf_token_view,
    register_view,
    login_view,
    current_user_view,
    logout_view,
)

urlpatterns = [
    path('employees/', EmployeeListView.as_view(), name='employee-list'),
    path('reviews/', ReviewListView.as_view(), name='review-list'),
    path('csrf/', csrf_token_view, name='csrf-token'),
    path('register/', register_view, name='register'),
    path('login/', login_view, name='login'),
    path('me/', current_user_view, name='current-user'),
    path('logout/', logout_view, name='logout'),
    path('reviews/<int:pk>/', ReviewDetailView.as_view(), name='review-detail'),
]