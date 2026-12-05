/**
 * @file resultMeta.js
 * @description Result status and evaluation-type metadata, score colour helpers
 * and the score formatter, shared by the result screens and ResultShared.jsx.
 */

import {
  Edit as DraftIcon,
  HourglassTop as SubmittedIcon,
  CheckCircle as PublishedIcon,
  Archive as ArchivedIcon,
} from '@mui/icons-material';
import { createElement } from 'react';
import { formatGrade } from '../../utils/gradeFormat';

// ─── Status meta (label + MUI colour) ────────────────────────────────────────

export const RESULT_STATUS_META = {
  DRAFT:     { label: 'Draft',     color: 'default',  icon: createElement(DraftIcon, { fontSize: 'small' }) },
  SUBMITTED: { label: 'Submitted', color: 'warning',  icon: createElement(SubmittedIcon, { fontSize: 'small' }) },
  PUBLISHED: { label: 'Published', color: 'success',  icon: createElement(PublishedIcon, { fontSize: 'small' }) },
  ARCHIVED:  { label: 'Archived',  color: 'secondary',icon: createElement(ArchivedIcon, { fontSize: 'small' }) },
};

export const EVAL_TYPE_META = {
  CC:        { label: 'Continuous', color: '#3b82f6' },
  EXAM:      { label: 'Exam',       color: '#8b5cf6' },
  RETAKE:    { label: 'Retake',     color: '#f97316' },
  PROJECT:   { label: 'Project',    color: '#14b8a6' },
  PRACTICAL: { label: 'Practical',  color: '#ec4899' },
};

// ─── Score colour helper (mirrors result model getScoreColor) ─────────────────

export const SCORE_COLOR = (score) => {
  if (score == null) return 'text.disabled';
  if (score < 7)  return 'error.main';
  if (score < 10) return 'warning.main';
  if (score < 14) return 'info.main';
  return 'success.main';
};

export const SCORE_BG_COLOR = (score) => {
  if (score == null) return 'background.neutral';
  if (score < 7)  return 'error.50';
  if (score < 10) return 'warning.50';
  if (score < 14) return 'info.50';
  return 'success.50';
};

// ─── Format score string ───────────────────────────────────────────────────────
// Delegates to the preference-aware formatter. LETTER/GPA use the persisted
// gradeBand snapshot when available, else fall back to a "14.50 / 20" fraction.

export const formatScore = (normalizedScore, rawScore, maxScore, gradeBand) =>
  formatGrade({ normalizedScore, score: rawScore, maxScore, gradeBand });
