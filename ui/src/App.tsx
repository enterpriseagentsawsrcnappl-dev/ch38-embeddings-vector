import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { OverviewPage } from './pages/OverviewPage';
import { ApiReferencePage } from './pages/ApiReferencePage';
import { GlossaryPage } from './pages/knowledge/GlossaryPage';
import { AboutPage } from './pages/knowledge/AboutPage';
import { ToolsPage } from './pages/knowledge/ToolsPage';
import { CodePage } from './pages/knowledge/CodePage';
import { LearnPage } from './pages/LearnPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="reference" element={<ApiReferencePage />} />
        <Route path="knowledge/glossary" element={<GlossaryPage />} />
        <Route path="knowledge/about" element={<AboutPage />} />
        <Route path="knowledge/tools" element={<ToolsPage />} />
        <Route path="knowledge/code" element={<CodePage />} />
        <Route path="learn" element={<LearnPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
