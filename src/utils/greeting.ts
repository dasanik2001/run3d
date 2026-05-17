/** Morning 5–11, afternoon 12–16, evening/night otherwise. */
export function getTimeGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function emailLocalPart(email: string | undefined | null): string {
  if (!email) return 'there';
  const local = email.split('@')[0]?.trim();
  return local || 'there';
}

export function formatGreetingLine(email: string | undefined | null): string {
  return `${getTimeGreeting()}, ${emailLocalPart(email)}`;
}
