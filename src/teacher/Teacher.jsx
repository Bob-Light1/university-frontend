/**
 * @file Teacher.jsx
 * @description Teacher layout — thin wrapper around AppShell.
 *
 * `feature` is the entitlement registry key of the module an entry opens.
 * AppShell removes the entries this campus does not have (design doc §8.2);
 * entries without a key belong to no single module (Home, Dashboard) or are
 * served by `core` ones (Schedule, Attendance → `student` / `teacher`).
 */

import HomeIcon               from '@mui/icons-material/Home';
import DashboardCustomizeIcon from '@mui/icons-material/DashboardCustomize';
import ExplicitIcon           from '@mui/icons-material/Explicit';
import AssessmentIcon         from '@mui/icons-material/Assessment';
import EventNoteIcon          from '@mui/icons-material/EventNote';
import ChecklistRtlIcon       from '@mui/icons-material/ChecklistRtl';
import MenuBookIcon           from '@mui/icons-material/MenuBook';
import DescriptionIcon        from '@mui/icons-material/Description';

import AppShell from '../components/AppShell';

const navItems = [
  { link: '/',                    label: 'Home',        icon: HomeIcon },
  { link: '/teacher',             label: 'Dashboard',   icon: DashboardCustomizeIcon },
  { link: '/teacher/examination', label: 'Examination', icon: ExplicitIcon,    feature: 'exam', space: 'examination' },
  { link: '/teacher/results',     label: 'Results',     icon: AssessmentIcon,  feature: 'result', space: 'results' },
  { link: '/teacher/schedule',    label: 'Schedule',    icon: EventNoteIcon, space: 'schedule' },
  { link: '/teacher/attendance',  label: 'Attendance',  icon: ChecklistRtlIcon, space: 'attendance' },
  { link: '/teacher/courses',     label: 'Courses',     icon: MenuBookIcon,    feature: 'course', space: 'courses' },
  { link: '/teacher/documents',   label: 'Documents',   icon: DescriptionIcon, feature: 'document', space: 'documents' },
];

export default function Teacher() {
  return (
    <AppShell
      navItems={navItems}
      drawerLabel="Teacher Portal"
      pageTitle="Teacher Dashboard"
    />
  );
}
