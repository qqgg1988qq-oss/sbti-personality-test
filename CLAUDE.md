# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is **SBTI Personality Assessment** (SBTI人格测试) - a Chinese personality testing system similar to MBTI but with 27 distinct personality types across 5 models and 15 dimensions. The project is created by B站UP主@蛆肉儿串儿.

## Architecture

### Data Flow
```
User Answers (30 questions + special drink gate)
    ↓
engine.js: calcDimensionScores() → scores per dimension (2-6 range)
    ↓
engine.js: scoresToLevels() → L/M/H levels (Low/Medium/High)
    ↓
engine.js: determineResult() → match against 27 types + special handling
    ↓
Primary type + secondary type + similarity score
```

### Core Files

| File | Purpose |
|------|---------|
| `engine.js` | Pure JS scoring engine - exports 4 functions, no DOM dependency |
| `questions.json` | 30 main questions + 2 special drink-gate questions |
| `dimensions.json` | 15 dimension definitions (S1-S3, E1-E3, A1-A3, Ac1-Ac3, So1-So3) across 5 models |
| `types.json` | 27 standard personality types + 2 special types (HHHH fallback, DRUNK hidden) |
| `config.json` | Scoring thresholds, display text, drink gate configuration |

### Scoring System

- **Dimensions**: 15 dimensions grouped into 5 models (Self, Emotion, Attitude, Action, Social)
- **Per dimension**: 2 questions, scores summed (range 2-6)
- **Level mapping**: L (2-3), M (4), H (5-6)
- **Pattern matching**: Manhattan distance between user vector and type pattern
- **Max distance**: 30 (15 dimensions × 2 max diff per dimension)
- **Similarity**: `(1 - distance/30) × 100%`

### Special Mechanics

**Drink Gate (酒鬼触发)**:
- If `drink_gate_q1` (爱好) selects option 3 (饮酒), shows `drink_gate_q2`
- If `drink_gate_q2` selects option 2 (灌白酒), activates **DRUNK** personality (overrides normal result)

**Fallback (傻乐者兜底)**:
- If best match similarity < 60%, returns **HHHH (傻乐者)** as primary, best match as secondary

## Engine API

```javascript
// Calculate raw dimension scores
export function calcDimensionScores(answers, questions) → { S1: 5, S2: 3, ... }

// Convert scores to L/M/H levels
export function scoresToLevels(scores, thresholds) → { S1: 'H', S2: 'L', ... }

// Parse pattern string "HHH-HMH-MHH..." into array
export function parsePattern(pattern) → ['H','H','H',...]

// Match user levels against a type pattern
export function matchType(userLevels, dimOrder, pattern) → { distance, exact, similarity }

// Full determination with special cases
export function determineResult(
  userLevels,
  dimOrder,
  standardTypes,
  specialTypes,
  options = { isDrunk: boolean }
) → { primary, secondary, rankings, mode }
```

## Data Structures

### Dimension Order (critical for pattern matching)
```
[S1, S2, S3, E1, E2, E3, A1, A2, A3, Ac1, Ac2, Ac3, So1, So2, So3]
```

### Type Pattern Format
```
"HHH-HMH-MHH-HHH-MHM" → represents all 15 dimensions in order
```

### Question Structure
```javascript
{
  id: "q1",
  dim: "S1",          // which dimension this question scores
  text: "...",        // question text
  options: [
    { label: "...", value: 1 },  // L倾向
    { label: "...", value: 2 },  // M倾向
    { label: "...", value: 3 }   // H倾向
  ]
}
```

## Personality Types (27 Standard + 2 Special)

Standard types include: CTRL (拿捏者), ATM-er (送钱者), Dior-s (雕丝), BOSS (领导者), THAN-K (感恩者), OH-NO (哦不人), GOGO (行人), SEXY (尤物), LOVE-R (多情者), MUM (妈妈), FAKE (伪人), OG8K (无所谓人), MALO (吗喽), JOKE-R (小丑), WOC! (握草人), THIN-K (思考者), SHIT (愤世者), ZZZZ (装死者), POOR (贫困者), MONK (僧人), IMSB (傻者), SOLO (孤儿), FU?K (草者), DEAD (死者), IMFW (废物)

Special: HHHH (傻乐者 - fallback), DRUNK (酒鬼 - hidden)

## Development Notes

- **Engine is pure functions**: No dependencies, can run in Node.js or browser
- **No build step**: Direct ES module exports
- **Test data**: Use the JSON files directly for testing scoring logic
- **Modifying patterns**: Any change to dimension order requires updating all type patterns
- **Adding questions**: Each dimension must have exactly 2 questions for scoring to work correctly

## Common Tasks

```bash
# Run engine test (if Node.js test file exists)
node test.js

# Validate JSON files
node -e "console.log(JSON.parse(require('fs').readFileSync('types.json')))"
```
