import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './components/PublicLayout';
import { SmoothScrollProvider } from './components/SmoothScrollProvider';
import { AppProvider } from './context/AppContext';
import {
  AboutHistoryPage,
  AboutOverviewPage,
  CentralBoardPage,
  FounderMessagePage,
  HeadStatementPage,
  ManagementBoardsPage,
  ManagingCommitteePage,
  PresidentMessagePage,
} from './pages/AboutPages';
import {
  AcademicProgramsPage,
  AcademicsOverviewPage,
  InstitutionalRulesPage,
  MarksDistributionPage,
  TeachersDirectoryPage,
} from './pages/AcademicsPages';
import {
  AdmissionRulesPage,
  AdmissionsApplyPage,
  AdmissionsOverviewPage,
} from './pages/AdmissionsPages';
import {
  CampusLifePage,
  ClassroomDisciplinePage,
  DownloadsPage,
  GalleryPage,
  GuardianGuidelinesPage,
  ParentGuidancePage,
  PrivacyPolicyPage,
  StudentInstructionsPage,
} from './pages/CampusAndGalleryPages';
import { ContactPage } from './pages/ContactPage';
import { DynamicCustomPage } from './pages/DynamicCustomPage';
import { HomePage } from './pages/HomePage';
import {
  EventDetailPage,
  EventsListPage,
  NewsDetailPage,
  NewsListPage,
  NoticesPage,
} from './pages/NewsNoticesEventsPages';
import { PortalPage } from './pages/portal/PortalPage';
import { ResultSearchPage } from './pages/ResultSearchPage';
import type { Locale } from './types';

function LocalizedRoutes({ locale }: { locale: Locale }) {
  return (
    <Routes>
      <Route element={<PublicLayout locale={locale} />}>
        <Route index element={<HomePage locale={locale} />} />
        <Route path="about" element={<AboutOverviewPage locale={locale} />} />
        <Route path="about/history" element={<AboutHistoryPage locale={locale} />} />
        <Route path="about/central-board" element={<CentralBoardPage locale={locale} />} />
        <Route path="about/managing-committee" element={<ManagingCommitteePage locale={locale} />} />
        <Route path="about/management" element={<ManagementBoardsPage locale={locale} />} />
        <Route path="about/founder" element={<FounderMessagePage locale={locale} />} />
        <Route path="about/president" element={<PresidentMessagePage locale={locale} />} />
        <Route path="about/head-of-institution" element={<HeadStatementPage locale={locale} />} />

        <Route path="academics" element={<AcademicsOverviewPage locale={locale} />} />
        <Route path="academics/programs" element={<AcademicProgramsPage locale={locale} />} />
        <Route path="academics/teachers" element={<TeachersDirectoryPage locale={locale} />} />
        <Route path="academics/marks-distribution" element={<MarksDistributionPage locale={locale} />} />
        <Route path="academics/rules" element={<InstitutionalRulesPage locale={locale} />} />

        <Route path="admissions" element={<AdmissionsOverviewPage locale={locale} />} />
        <Route path="admissions/rules" element={<AdmissionRulesPage locale={locale} />} />
        <Route path="admissions/apply" element={<AdmissionsApplyPage locale={locale} />} />

        <Route path="campus-life" element={<CampusLifePage locale={locale} />} />
        <Route path="campus-life/guardian-guidelines" element={<GuardianGuidelinesPage locale={locale} />} />
        <Route path="campus-life/student-instructions" element={<StudentInstructionsPage locale={locale} />} />
        <Route path="campus-life/classroom-discipline" element={<ClassroomDisciplinePage locale={locale} />} />
        <Route path="campus-life/parent-guidance" element={<ParentGuidancePage locale={locale} />} />

        <Route path="notices" element={<NoticesPage locale={locale} />} />
        <Route path="events" element={<EventsListPage locale={locale} />} />
        <Route path="events/:slug" element={<EventDetailPage locale={locale} />} />
        <Route path="news" element={<NewsListPage locale={locale} />} />
        <Route path="news/:slug" element={<NewsDetailPage locale={locale} />} />
        <Route path="gallery" element={<GalleryPage locale={locale} />} />
        <Route path="downloads" element={<DownloadsPage locale={locale} />} />
        <Route path="contact" element={<ContactPage locale={locale} />} />
        <Route path="results" element={<ResultSearchPage locale={locale} />} />
        <Route path="privacy-policy" element={<PrivacyPolicyPage locale={locale} />} />

        {/* Unlimited Super Admin dynamic custom pages & localized 404 fallback */}
        <Route path=":slug" element={<DynamicCustomPage locale={locale} />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <SmoothScrollProvider>
          <Routes>
            {/* Default Bangla Website Route */}
            <Route path="/" element={<Navigate to="/bn" replace />} />
            <Route path="/bn/*" element={<LocalizedRoutes locale="bn" />} />
            <Route path="/en/*" element={<LocalizedRoutes locale="en" />} />
            <Route path="/ar/*" element={<LocalizedRoutes locale="ar" />} />

            {/* Portal & Role-Specific Dashboard Routes */}
            <Route path="/portal" element={<PortalPage routeMode="auto" />} />
            <Route path="/portal/register" element={<PortalPage routeMode="register" />} />
            <Route path="/portal/student" element={<PortalPage routeMode="student" />} />
            <Route path="/portal/teacher" element={<PortalPage routeMode="teacher" />} />
            <Route path="/portal/principal" element={<PortalPage routeMode="principal" />} />
            <Route path="/portal/admin" element={<PortalPage routeMode="admin" />} />
            <Route path="/portal/super-admin" element={<PortalPage routeMode="admin" />} />
            <Route path="/portal/guardian" element={<PortalPage routeMode="guardian" />} />
            <Route path="/bn/portal" element={<Navigate to="/portal" replace />} />
            <Route path="/en/portal" element={<Navigate to="/portal" replace />} />
            <Route path="/ar/portal" element={<Navigate to="/portal" replace />} />

            {/* Unprefixed public convenience redirects to default /bn */}
            <Route path="/about/*" element={<Navigate to="/bn/about" replace />} />
            <Route path="/academics/*" element={<Navigate to="/bn/academics" replace />} />
            <Route path="/admissions/*" element={<Navigate to="/bn/admissions" replace />} />
            <Route path="/campus-life/*" element={<Navigate to="/bn/campus-life" replace />} />
            <Route path="/notices" element={<Navigate to="/bn/notices" replace />} />
            <Route path="/events/*" element={<Navigate to="/bn/events" replace />} />
            <Route path="/news/*" element={<Navigate to="/bn/news" replace />} />
            <Route path="/gallery" element={<Navigate to="/bn/gallery" replace />} />
            <Route path="/downloads" element={<Navigate to="/bn/downloads" replace />} />
            <Route path="/contact" element={<Navigate to="/bn/contact" replace />} />
            <Route path="/results" element={<Navigate to="/bn/results" replace />} />
            <Route path="/privacy-policy" element={<Navigate to="/bn/privacy-policy" replace />} />
            <Route path="*" element={<Navigate to="/bn" replace />} />
          </Routes>
        </SmoothScrollProvider>
      </BrowserRouter>
    </AppProvider>
  );
}
