import type { z } from "zod";
import type {
  CaveatFlagSchema,
  CampaignDefSchema,
  CollageCardSchema,
  DistractorModeSchema,
  EraIdSchema,
  FakeItemSchema,
  FinaleDefSchema,
  FinaleKindSchema,
  FrontmatterSchema,
  GraphEdgeSchema,
  GraphNodeSchema,
  PassageSchema,
  PersonSchema,
  QuestionKindSchema,
  QuoteSchema,
  RegionIdSchema,
  RestrictedReferenceSchema,
  RightsStatusSchema,
  ScenarioDefSchema,
  ScenarioRewardSchema,
  TransmissionSchema,
  WorkSchema,
} from "./schema";

export type RightsStatus = z.infer<typeof RightsStatusSchema>;
export type CaveatFlag = z.infer<typeof CaveatFlagSchema>;
export type Transmission = z.infer<typeof TransmissionSchema>;
export type QuestionKind = z.infer<typeof QuestionKindSchema>;
export type DistractorMode = z.infer<typeof DistractorModeSchema>;
export type EraId = z.infer<typeof EraIdSchema>;
export type RegionId = z.infer<typeof RegionIdSchema>;
export type Frontmatter = z.infer<typeof FrontmatterSchema>;
export type Person = z.infer<typeof PersonSchema>;
export type Quote = z.infer<typeof QuoteSchema>;
export type FakeItem = z.infer<typeof FakeItemSchema>;
export type RestrictedReference = z.infer<typeof RestrictedReferenceSchema>;
export type Passage = z.infer<typeof PassageSchema>;
export type GraphNode = z.infer<typeof GraphNodeSchema>;
export type GraphEdge = z.infer<typeof GraphEdgeSchema>;
export type ScenarioDef = z.infer<typeof ScenarioDefSchema>;
export type CampaignDef = z.infer<typeof CampaignDefSchema>;
export type FinaleKind = z.infer<typeof FinaleKindSchema>;
export type FinaleDef = z.infer<typeof FinaleDefSchema>;
export type ScenarioReward = z.infer<typeof ScenarioRewardSchema>;
export type CollageCard = z.infer<typeof CollageCardSchema>;
export type Work = z.infer<typeof WorkSchema>;
