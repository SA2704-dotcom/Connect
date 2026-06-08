/**
 * Auto-Mod Bot Simulator
 * Scans strings for banned words or inappropriate content.
 */

const BANNED_WORDS = [
  'hack',
  'malware',
  'virus',
  'illegal',
  // Add more as needed
]

export function scanMessage(text: string): { isSafe: boolean; reason?: string } {
  const lowerText = text.toLowerCase()
  
  for (const word of BANNED_WORDS) {
    if (lowerText.includes(word)) {
      return { 
        isSafe: false, 
        reason: `Your message was blocked by Auto-Mod for containing inappropriate/dangerous content: "${word}"` 
      }
    }
  }

  // Future integration: call an external AI API here to check for grooming or abuse

  return { isSafe: true }
}
