from django.contrib.auth.models import User
from rest_framework import serializers


class SignupSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(min_length=8, write_only=True, style={"input_type": "password"})
    confirm_password = serializers.CharField(min_length=8, write_only=True, style={"input_type": "password"})

    def validate_username(self, value: str) -> str:
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate_email(self, value: str) -> str:
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate(self, attrs):
        if attrs.get("password") != attrs.get("confirm_password"):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        full_name = validated_data.pop("full_name", "").strip()
        password = validated_data.pop("password")
        validated_data.pop("confirm_password", None)

        # Store full name into first_name; keep it simple for now (no custom user model)
        first_name = full_name

        user = User(
            username=validated_data["username"],
            email=validated_data["email"],
            first_name=first_name,
        )
        user.set_password(password)
        user.save()
        return user

    def to_representation(self, instance: User):
        return {
            "id": instance.id,
            "username": instance.username,
            "email": instance.email,
            "full_name": instance.first_name,
        }


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="first_name", read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "full_name"]
        read_only_fields = ["id", "username", "email", "full_name"]


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True, write_only=True, style={"input_type": "password"})
    new_password = serializers.CharField(required=True, min_length=8, write_only=True, style={"input_type": "password"})
    confirm_new_password = serializers.CharField(required=True, min_length=8, write_only=True, style={"input_type": "password"})

    def validate_old_password(self, value):
        user = self.context.get("user")
        if not user.check_password(value):
            raise serializers.ValidationError("Old password is incorrect.")
        return value

    def validate(self, attrs):
        if attrs.get("new_password") != attrs.get("confirm_new_password"):
            raise serializers.ValidationError({"confirm_new_password": "New passwords do not match."})
        return attrs

    def save(self):
        user = self.context.get("user")
        user.set_password(self.validated_data["new_password"])
        user.save()
        return user
