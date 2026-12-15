export const FIXTURE_PACKAGE = 'com.android.shell';

export function isFixturePackage(packageName: string): boolean {
  return packageName === FIXTURE_PACKAGE;
}
