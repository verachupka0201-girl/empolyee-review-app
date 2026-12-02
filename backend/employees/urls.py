from django.urls import path
from .views import (
    EmployeeListView,
    ReviewListView,
    csrf_token_view,
    register_view,
)

urlpatterns = [
    path('employees/', EmployeeListView.as_view(), name='employee-list'),
    path('reviews/', ReviewListView.as_view(), name='review-list'),
    path('csrf/', csrf_token_view, name='csrf-token'),
    path('register/', register_view, name='register'),
]