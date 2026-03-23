class AppException(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400):
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class NotFoundError(AppException):
    def __init__(self, resource: str):
        super().__init__("NOT_FOUND", f"{resource}不存在", 404)


class AuthError(AppException):
    def __init__(self, message: str = "认证失败"):
        super().__init__("UNAUTHORIZED", message, 401)


class ForbiddenError(AppException):
    def __init__(self, message: str = "权限不足"):
        super().__init__("FORBIDDEN", message, 403)


class ValidationError(AppException):
    def __init__(self, message: str):
        super().__init__("VALIDATION_ERROR", message, 422)
