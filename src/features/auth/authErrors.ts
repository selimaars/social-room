export function getAuthErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Неверный адрес электронной почты или пароль.";
  }
  if (normalized.includes("user already registered")) {
    return "Аккаунт с таким адресом уже существует.";
  }
  if (normalized.includes("password should be")) {
    return "Пароль не соответствует требованиям Supabase Auth.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Подтверждение почты всё ещё включено в настройках Supabase.";
  }
  if (message) {
    return message;
  }

  return "Не удалось выполнить запрос к Supabase Auth. Попробуйте ещё раз.";
}
