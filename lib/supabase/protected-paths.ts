// 로그인을 요구하는 화면. 하위 경로도 함께 보호한다.
const PROTECTED_PATHS = ["/settings", "/saved"];

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
