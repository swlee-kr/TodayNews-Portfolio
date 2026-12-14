import { createBrowserRouter, redirect } from "react-router";
import { RootLayout, type RouteHandle } from "./components/RootLayout";
import { auth } from "./lib/auth";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import BoardPage from "./pages/BoardPage";
import PostDetailPage from "./pages/PostDetailPage";
import PostWritePage from "./pages/PostWritePage";
import NotFoundPage from "./pages/NotFoundPage";

/*
 * 화면에 들어가기 전에 로그인 여부를 확인한다.
 * 새로고침 직후에는 로그인 쿠키가 살아 있는지 서버에 먼저 묻는다(auth.restore).
 * 실제 접근 차단은 서버의 권한 검사가 맡고, 여기서는 화면 이동만 정리한다.
 */
async function requireUser({ request }: { request: Request }) {
  await auth.restore();
  if (!auth.get().user) {
    // 로그인하면 원래 가려던 화면으로 돌아온다
    const { pathname, search } = new URL(request.url);
    throw redirect(`/login?next=${encodeURIComponent(pathname + search)}`);
  }
  return null;
}

async function requireAdmin(args: { request: Request }) {
  await requireUser(args);
  if (auth.get().user?.role !== "ADMIN") throw redirect("/");
  return null;
}

async function guestOnly() {
  await auth.restore();
  if (auth.get().user) throw redirect("/");
  return null;
}

const h = (handle: RouteHandle) => handle;

// 로그인 확인은 주소(경로)가 바뀔 때만 다시 한다. 탭·검색어 같은 ?쿼리 변경에는 다시 돌지 않는다
const onPathChange = ({ currentUrl, nextUrl }: { currentUrl: URL; nextUrl: URL }) =>
  currentUrl.pathname !== nextUrl.pathname;

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    loader: () => auth.restore().then(() => null),
    shouldRevalidate: onPathChange,
    hydrateFallbackElement: (
      <div className="boot" aria-busy="true" aria-label="불러오는 중">
        <div className="spinner" />
      </div>
    ),
    children: [
      // 뉴스와 게시판은 로그인 없이 볼 수 있다. 글쓰기·댓글·관리자만 로그인이 필요하다
      { path: "/", element: <HomePage />, handle: h({ title: "오늘의 경제 뉴스" }) },
      { path: "/login", element: <LoginPage />, loader: guestOnly, handle: h({ title: "로그인", chrome: false }) },
      { path: "/register", element: <RegisterPage />, loader: guestOnly, handle: h({ title: "회원가입", chrome: false }) },
      { path: "/board", element: <BoardPage />, handle: h({ title: "투자 자유게시판" }) },
      { path: "/board/write", element: <PostWritePage />, loader: requireUser, shouldRevalidate: onPathChange, handle: h({ title: "새 글 작성" }) },
      { path: "/board/:id", element: <PostDetailPage />, handle: h({ title: "게시글" }) },
      {
        // 관리자 화면은 관리자만 쓰므로 따로 받아 첫 화면을 가볍게 한다
        path: "/admin",
        loader: requireAdmin,
        shouldRevalidate: onPathChange,
        lazy: () => import("./pages/AdminPage").then((m) => ({ Component: m.default })),
        handle: h({ title: "서비스 운영" }),
      },
      { path: "*", element: <NotFoundPage />, handle: h({ title: "페이지를 찾을 수 없어요" }) },
    ],
  },
]);
