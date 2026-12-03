from rest_framework import serializers
from .models import Employee, Review

class EmployeeSerializer(serializers.ModelSerializer):
    class Meta: 
        model = Employee
        fields = '__all__'

class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = '__all__'     
        read_only_fields = ('reviewer', 'created_at')   