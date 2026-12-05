/**
 * @file documentAccess.js
 * @description Frontend mirrors of the document model enums (document.model.js),
 * role-based document permission helpers and MIME labels.
 */

// ─── ENUMS (mirrored from document.model.js) ──────────────────────────────────

export const DOCUMENT_ENUMS = {
  STATUS: [
    { value: 'DRAFT',     label: 'Draft' },
    { value: 'PUBLISHED', label: 'Published' },
    { value: 'ARCHIVED',  label: 'Archived' },
    { value: 'LOCKED',    label: 'Locked' },
  ],

  TYPE: [
    { value: 'STUDENT_ID_CARD',    label: 'Student ID Card',   restricted: true  },
    { value: 'STUDENT_TRANSCRIPT', label: 'Transcript',        restricted: true  },
    { value: 'STUDENT_BADGE',      label: 'Student Badge',     restricted: true  },
    { value: 'TEACHER_PAYSLIP',    label: 'Teacher Payslip',   restricted: true  },
    { value: 'TEACHER_BADGE',      label: 'Teacher Badge',     restricted: true  },
    { value: 'TEACHER_CONTRACT',   label: 'Teacher Contract',  restricted: true  },
    { value: 'CLASS_LIST',         label: 'Class List',        restricted: true  },
    { value: 'COURSE_MATERIAL',    label: 'Course Material',   restricted: false },
    { value: 'ADMINISTRATIVE',     label: 'Administrative',    restricted: true  },
    { value: 'REPORT',             label: 'Report',            restricted: true  },
    { value: 'PARTNER_BADGE',      label: 'Partner Badge',     restricted: true  },
    { value: 'PARENT_BADGE',       label: 'Parent Badge',      restricted: true  },
    { value: 'CUSTOM',             label: 'Custom',            restricted: true  },
    { value: 'IMPORTED',           label: 'Imported File',     restricted: false },
  ],

  CATEGORY: [
    { value: 'ACADEMIC',        label: 'Academic' },
    { value: 'ADMINISTRATIVE',  label: 'Administrative' },
    { value: 'FINANCIAL',       label: 'Financial' },
    { value: 'IDENTITY',        label: 'Identity' },
    { value: 'COMMUNICATION',   label: 'Communication' },
  ],

  RETENTION: [
    { value: 'PERMANENT',  label: 'Permanent' },
    { value: '10_YEARS',   label: '10 Years' },
    { value: '5_YEARS',    label: '5 Years' },
    { value: '1_YEAR',     label: '1 Year' },
    { value: 'CUSTOM',     label: 'Custom' },
  ],

  SEMESTER: [
    { value: 'S1',     label: 'Semester 1' },
    { value: 'S2',     label: 'Semester 2' },
    { value: 'Annual', label: 'Annual' },
  ],
};

// ─── ACCESS HELPERS ───────────────────────────────────────────────────────────

/** Roles that have full document management access */
const MANAGER_ROLES = ['ADMIN', 'DIRECTOR', 'CAMPUS_MANAGER'];

/**
 * Returns true if the user role allows creating/editing documents.
 * TEACHER can only manage COURSE_MATERIAL type.
 * @param {string} role
 * @param {string} [type]
 */
export const canUserEdit = (role, type) => {
  if (MANAGER_ROLES.includes(role)) return true;
  if (role === 'TEACHER' && type === 'COURSE_MATERIAL') return true;
  return false;
};

/**
 * Returns true if the user role allows creating share links.
 * @param {string} role
 */
export const canUserShare = (role) => MANAGER_ROLES.includes(role);

/**
 * Returns true if role can perform workflow transitions (publish, archive, lock).
 * @param {string} role
 */
export const canUserWorkflow = (role) => MANAGER_ROLES.includes(role);

/**
 * Returns the list of document types accessible by a given role.
 * @param {string} role
 */
export const getAccessibleTypes = (role) => {
  if (MANAGER_ROLES.includes(role)) return DOCUMENT_ENUMS.TYPE;
  if (role === 'TEACHER') return DOCUMENT_ENUMS.TYPE.filter((t) => !t.restricted);
  // Students / parents: read-only access — filter handled server-side
  return DOCUMENT_ENUMS.TYPE;
};

// ─── MIME TYPE ICON ───────────────────────────────────────────────────────────

export const getMimeLabel = (mimeType) => {
  const map = {
    'application/pdf':  'PDF',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
    'application/msword': 'DOC',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
    'application/vnd.ms-excel': 'XLS',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
    'image/jpeg': 'JPEG',
    'image/png':  'PNG',
    'image/webp': 'WEBP',
    'text/plain': 'TXT',
    'text/csv':   'CSV',
    'text/markdown': 'MD',
  };
  return map[mimeType] ?? 'FILE';
};
