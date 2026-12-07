// 화면 이동 — 노션 '웹 화면 설계' 화면 흐름
//   V1 /                         프로젝트 목록 (이규동)
//   V2 /projects/:id             프로젝트 상세 탭 틀 (이규동)
//        (첫 탭)                  카드 결과 (이규동)
//        /plan                   구성안·근거 (이용석)
//        /timeline               제작 과정 (이규동)
//   V3 /eval                     평가 대시보드 (이용석)
//   V4 /compare?a=<id>&b=<id>    버전 비교 (이용석, 권장)
//   S1 /studio                   작업실 — 웹 모드, npm run studio로 켰을 때만 (이규동)
//   S2 /studio/new · /:id/edit   새 제작 · 입력 고치기 (이규동)
//   S4 /studio/people            3~4장 인물 사진 관리
//   S3 /studio/:id               제작 진행: 승인·수정 요청·내보내기 (이규동)
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './components/Layout';
import { GuidePage } from './screens/guide/GuidePage';
import { ProjectListPage } from './screens/project-list/ProjectListPage';
import { ProjectDetailPage } from './screens/project-detail/ProjectDetailPage';
import { CardResultTab } from './screens/project-detail/tabs/CardResultTab';
import { PlanEvidenceTab } from './screens/project-detail/tabs/PlanEvidenceTab';
import { TimelineTab } from './screens/project-detail/tabs/TimelineTab';
import { EvalDashboardPage } from './screens/eval-dashboard/EvalDashboardPage';
import { VersionComparePage } from './screens/version-compare/VersionComparePage';
import { NotFoundPage } from './screens/NotFoundPage';
import { RouteError } from './components/StateView';
import { StudioHomePage } from './screens/studio/StudioHomePage';
import { ProductFormPage } from './screens/studio/ProductFormPage';
import { StudioProductPage } from './screens/studio/StudioProductPage';
import { PeoplePage } from './screens/studio/PeoplePage';

const router = createBrowserRouter(
  [
    { path: 'office', lazy: async () => ({ Component: (await import('./screens/office/OfficePage')).OfficePage }), errorElement: <RouteError /> },
    {
      element: <Layout />,
      children: [
        {
          // 화면 코드에서 오류가 나도 헤더는 남기고 이 자리에 안내를 보여줌
          errorElement: <RouteError />,
          children: [
            { index: true, element: <ProjectListPage /> },
            {
              path: 'projects/:id',
              element: <ProjectDetailPage />,
              children: [
                { index: true, element: <CardResultTab /> },
                { path: 'plan', element: <PlanEvidenceTab /> },
                { path: 'timeline', element: <TimelineTab /> },
              ],
            },
            { path: 'eval', element: <EvalDashboardPage /> },
            { path: 'compare', element: <VersionComparePage /> },
            { path: 'studio', element: <StudioHomePage /> },
            { path: 'review', lazy: async () => ({ Component: (await import('./screens/review/ReviewRenewalPage')).ReviewRenewalPage }) },
            { path: 'studio/new', element: <ProductFormPage /> },
            { path: 'studio/people', element: <PeoplePage /> },
            { path: 'studio/:id', element: <StudioProductPage /> },
            { path: 'studio/:id/edit', element: <ProductFormPage /> },
            { path: 'guide', element: <GuidePage /> },
            { path: '*', element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);

export function App() {
  return <RouterProvider router={router} />;
}
