/**
 * @file Mentor.jsx
 * @description Mentor portal layout — thin wrapper around AppShell.
 *
 * `feature` is the entitlement registry key of the module an entry opens.
 * AppShell removes the entries this campus does not have (design doc §8.2);
 * entries without a key belong to no single module (Home, Dashboard) or are
 * served by `core` ones (Schedule, Attendance → `student` / `teacher`).
 */

import HomeIcon         from '@mui/icons-material/Home';
import DashboardIcon    from '@mui/icons-material/DashboardCustomize';
import GroupIcon        from '@mui/icons-material/Group';
import AssessmentIcon   from '@mui/icons-material/Assessment';
import ChecklistIcon    from '@mui/icons-material/ChecklistRtl';
import MenuBookIcon     from '@mui/icons-material/MenuBook';
import NotificationsIcon from '@mui/icons-material/Notifications';

import AppShell from '../components/AppShell';

const navItems = [
  { link: '/',                    label: 'Home',           icon: HomeIcon },
  { link: '/mentor',              label: 'Dashboard',      icon: DashboardIcon },
  { link: '/mentor/students',     label: 'My Students',    icon: GroupIcon, space: 'mentees' },
  { link: '/mentor/results',      label: 'Results',        icon: AssessmentIcon,   feature: 'result', space: 'results' },
  { link: '/mentor/attendance',   label: 'Attendance',     icon: ChecklistIcon, space: 'attendance' },
  { link: '/mentor/courses',      label: 'Courses',        icon: MenuBookIcon,     feature: 'course', space: 'courses' },
  { link: '/mentor/notification', label: 'Announcements',  icon: NotificationsIcon, feature: 'announcement', space: 'announcements' },
];

export default function Mentor() {
  return (
    <AppShell
      navItems={navItems}
      drawerLabel="Mentor Portal"
      pageTitle="Mentor Dashboard"
    />
  );
}
