/**
 * @file CustomText.jsx
 * @description Render an ADMIN-authored text in its own language and direction,
 * or the built-in translated text when none was written.
 */
import { customText } from '../showcaseModel';

export default function CustomText(allProps) {
  const { as: Tag = 'p', data, copyKey, fallback, ...props } = allProps;
  const custom = customText(data, copyKey);
  return custom
    ? <Tag {...props} lang={custom.lang} dir={custom.dir}>{custom.text}</Tag>
    : <Tag {...props}>{fallback}</Tag>;
}
