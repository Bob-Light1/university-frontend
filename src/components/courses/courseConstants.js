/**
 * @file courseConstants.js
 * @description Frontend mirrors of the course model enums (course.model.js).
 */

// ─── ENUMS (mirrored from course.model.js) ────────────────────────────────────

export const COURSE_ENUMS = {
  CATEGORY: ['Core', 'Elective', 'Remedial', 'Advanced', 'Professional', 'General'],

  DIFFICULTY: [
    { value: 'BEGINNER',     label: 'Beginner' },
    { value: 'INTERMEDIATE', label: 'Intermediate' },
    { value: 'ADVANCED',     label: 'Advanced' },
    { value: 'EXPERT',       label: 'Expert' },
  ],

  VISIBILITY: [
    { value: 'PUBLIC',     label: 'Public' },
    { value: 'INTERNAL',   label: 'Internal' },
    { value: 'RESTRICTED', label: 'Restricted' },
  ],

  APPROVAL_STATUS: [
    { value: 'DRAFT',          label: 'Draft' },
    { value: 'PENDING_REVIEW', label: 'Pending Review' },
    { value: 'APPROVED',       label: 'Approved' },
    { value: 'REJECTED',       label: 'Rejected' },
  ],

  SESSION_TYPE: ['LECTURE', 'TUTORIAL', 'PRACTICAL', 'EXAM', 'WORKSHOP'],

  PERIOD_TYPE: [
    { value: 'week',    label: 'Week' },
    { value: 'session', label: 'Session' },
    { value: 'module',  label: 'Module' },
    { value: 'chapter', label: 'Chapter' },
  ],

  RESOURCE_TYPE: ['PDF', 'VIDEO', 'LINK', 'DOCUMENT', 'SPREADSHEET', 'OTHER'],

  LANGUAGE: [
    { value: 'fr',    label: 'French' },
    { value: 'en',    label: 'English' },
    { value: 'es',    label: 'Spanish' },
    { value: 'ar',    label: 'Arabic' },
    { value: 'pt',    label: 'Portuguese' },
    { value: 'de',    label: 'German' },
    { value: 'zh',    label: 'Chinese' },
    { value: 'other', label: 'Other' },
  ],

  PREREQUISITE_TYPE: [
    { value: 'REQUIRED',    label: 'Required' },
    { value: 'RECOMMENDED', label: 'Recommended' },
  ],
};
