export interface NotificationRule {
  id: string;
  source: 'NOTIFICATION';
  bankId: string;
  packagePattern: string;
  titlePattern: string | null;
  pattern: string;
  flags: string;
  expectedType: 'INCOME' | 'EXPENSE' | null;
  kind: string | null;
  amountFormat: string;
  dateFormat: string;
  currencyHint: string | null;
  priority: number;
  enabled: boolean;
  synthetic: boolean;
  version: number;
}

export interface NotificationEventLike {
  packageName: string;
  title: string;
  text: string;
}

const MAX_PATTERN_LENGTH = 500;
const MAX_TEXT_LENGTH = 2000;
const ALLOWED_FLAGS = /^[imsu]*$/;

export function normalizeText(value: string): string {
  return value
    .slice(0, MAX_TEXT_LENGTH)
    .replace(/\u00a0/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function isRuleAvailableInBuild(
  rule: NotificationRule,
  isDebug: boolean
): boolean {
  return !rule.synthetic || isDebug;
}

export function validateRulePattern(rule: NotificationRule): boolean {
  if (rule.pattern.length === 0 || rule.pattern.length > MAX_PATTERN_LENGTH) return false;
  if (!ALLOWED_FLAGS.test(rule.flags)) return false;
  if (/\\[1-9]/.test(rule.pattern)) return false;
  if (/\([^)]*[+*][^)]*\)[+*{]/.test(rule.pattern)) return false;
  if (/\(\.\*\)[*+]|\(\.\+\)[*+]/.test(rule.pattern)) return false;
  return true;
}

export function isPackageAllowed(
  packageName: string,
  rules: readonly NotificationRule[],
  isFixture = false
): boolean {
  if (isFixture && packageName === 'com.android.shell') return true;
  return rules.some((rule) => {
    if (!rule.enabled || !rule.packagePattern) return false;
    try {
      return new RegExp(rule.packagePattern).test(packageName);
    } catch {
      return false;
    }
  });
}

export interface RuleMatch {
  rule: NotificationRule;
  groups: Record<string, string>;
}

export function matchRule(
  event: NotificationEventLike,
  rules: readonly NotificationRule[],
  isFixture = false
): RuleMatch | null {
  if (!isPackageAllowed(event.packageName, rules, isFixture)) return null;

  const text = normalizeText(`${event.title} ${event.text}`);
  if (!text) return null;

  const candidates = rules
    .filter((rule) => rule.enabled && validateRulePattern(rule))
    .filter((rule) => {
      if (!rule.titlePattern) return true;
      try {
        return new RegExp(normalizeText(rule.titlePattern), 'i').test(
          normalizeText(event.title)
        );
      } catch {
        return false;
      }
    })
    .sort((left, right) => right.priority - left.priority);

  for (const rule of candidates) {
    if (!isPackageAllowed(event.packageName, [rule], isFixture)) continue;
    try {
      const match = new RegExp(rule.pattern, rule.flags).exec(text);
      if (!match?.groups) continue;
      const groups: Record<string, string> = {};
      for (const [key, value] of Object.entries(match.groups)) {
        if (value) groups[key] = value;
      }
      return { rule, groups };
    } catch {
      // Una plantilla inválida no puede bloquear las demás.
    }
  }

  return null;
}
