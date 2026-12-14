export const FIXTURE_PACKAGE = 'com.android.shell';

export function isFixturePackage(packageName: string, isDebug: boolean): boolean {
  return isDebug && packageName === FIXTURE_PACKAGE;
}
