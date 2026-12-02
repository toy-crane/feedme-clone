const MESSAGES: Record<string, string> = {
  invalid_credentials: "이메일 또는 비밀번호가 올바르지 않아요.",
  user_already_exists: "이미 가입된 이메일이에요. 로그인해 주세요.",
  email_exists: "이미 가입된 이메일이에요. 로그인해 주세요.",
  weak_password: "비밀번호가 너무 약해요. 6자 이상으로 정해 주세요.",
  over_request_rate_limit: "요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.",
};

const FALLBACK = "문제가 생겼어요. 잠시 뒤에 다시 시도해 주세요.";

export function authErrorMessage(error: { code?: string } | null | undefined): string {
  return (error?.code && MESSAGES[error.code]) || FALLBACK;
}
