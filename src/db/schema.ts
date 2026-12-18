import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core';

export const pantryItems = pgTable('pantry_items', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  canonicalName: text('canonical_name').notNull(),
  category: text('category').notNull().default('Pantry'),
  quantity: doublePrecision('quantity').notNull(),
  unit: text('unit').notNull().default('pcs'),
  expiryDate: text('expiry_date').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const recipes = pgTable('recipes', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  cuisine: text('cuisine').notNull().default('International'),
  prepTimeMins: integer('prep_time_mins').notNull().default(15),
  cookTimeMins: integer('cook_time_mins').notNull().default(25),
  servings: integer('servings').notNull().default(4),
  steps: jsonb('steps').$type<string[]>().notNull(),
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  imageUrl: text('image_url'),
  isPublic: boolean('is_public').notNull().default(true),
  isAiGenerated: boolean('is_ai_generated').notNull().default(false),
  aiProviderUsed: text('ai_provider_used'),
  graphContext: jsonb('graph_context').$type<Record<string, unknown> | null>(),
  isFlagged: boolean('is_flagged').notNull().default(false),
  flagReason: text('flag_reason'),
  flagCount: integer('flag_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const recipeIngredients = pgTable('recipe_ingredients', {
  id: serial('id').primaryKey(),
  recipeId: integer('recipe_id')
    .notNull()
    .references(() => recipes.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  canonicalName: text('canonical_name').notNull(),
  quantity: doublePrecision('quantity').notNull(),
  unit: text('unit').notNull(),
  category: text('category').notNull().default('Pantry'),
});

export const mealPlans = pgTable('meal_plans', {
  id: serial('id').primaryKey(),
  weekStart: text('week_start').notNull(),
  dayOfWeek: integer('day_of_week').notNull(),
  mealSlot: text('meal_slot').notNull(),
  recipeId: integer('recipe_id')
    .notNull()
    .references(() => recipes.id, { onDelete: 'cascade' }),
  servings: integer('servings').notNull().default(4),
});

export const shoppingListItems = pgTable('shopping_list_items', {
  id: serial('id').primaryKey(),
  weekStart: text('week_start').notNull(),
  canonicalName: text('canonical_name').notNull(),
  displayName: text('display_name').notNull(),
  quantity: doublePrecision('quantity').notNull().default(1),
  unit: text('unit').notNull().default('pcs'),
  category: text('category').notNull().default('Pantry'),
  isChecked: boolean('is_checked').notNull().default(false),
  isManual: boolean('is_manual').notNull().default(false),
});

export const kgNodes = pgTable('kg_nodes', {
  id: text('id').primaryKey(),
  nodeType: text('node_type').notNull(),
  name: text('name').notNull(),
  canonicalName: text('canonical_name').notNull(),
  properties: jsonb('properties').$type<Record<string, unknown>>().notNull().default({}),
});

export const kgEdges = pgTable('kg_edges', {
  id: serial('id').primaryKey(),
  sourceId: text('source_id')
    .notNull()
    .references(() => kgNodes.id, { onDelete: 'cascade' }),
  targetId: text('target_id')
    .notNull()
    .references(() => kgNodes.id, { onDelete: 'cascade' }),
  relation: text('relation').notNull(),
  weight: doublePrecision('weight').notNull().default(0.85),
  rationale: text('rationale').notNull(),
});

export const aiProviderConfigs = pgTable('ai_provider_configs', {
  provider: text('provider').primaryKey(),
  displayName: text('display_name').notNull(),
  apiKey: text('api_key').notNull().default(''),
  selectedModel: text('selected_model').notNull(),
  availableModels: jsonb('available_models').$type<string[]>().notNull(),
  isActive: boolean('is_active').notNull().default(false),
  lastTestStatus: text('last_test_status').default('untested'),
  lastTestMessage: text('last_test_message'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Better Auth standard tables provisioned on Neon
export const authUsers = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const authSessions = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
});

export const authAccounts = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const authVerifications = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
