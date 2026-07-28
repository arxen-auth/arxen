-- CreateTable
CREATE TABLE "hierarchy_node" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "parentNodeId" TEXT,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hierarchy_node_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "deprecatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "attributeLookupUrl" TEXT,
    "attributeLookupSecret" TEXT,

    CONSTRAINT "resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "action" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "deprecatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "action_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_profile" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isSystemDefined" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "access_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_grant" (
    "id" TEXT NOT NULL,
    "accessProfileId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "actionIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_grant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_profile_assignment" (
    "id" TEXT NOT NULL,
    "accessProfileId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "scopeHierarchyNodeId" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedBy" TEXT,

    CONSTRAINT "access_profile_assignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "condition_set" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "conditions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "condition_set_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "policy" (
    "id" TEXT NOT NULL,
    "accessProfileId" TEXT,
    "resourceId" TEXT,
    "actionId" TEXT,
    "conditionSetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "policy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relationship_tie" (
    "id" TEXT NOT NULL,
    "subjectUserId" TEXT NOT NULL,
    "relation" TEXT NOT NULL,
    "resourceInstanceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "relationship_tie_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hierarchy_node_organizationId_idx" ON "hierarchy_node"("organizationId");

-- CreateIndex
CREATE INDEX "hierarchy_node_parentNodeId_idx" ON "hierarchy_node"("parentNodeId");

-- CreateIndex
CREATE UNIQUE INDEX "resource_name_key" ON "resource"("name");

-- CreateIndex
CREATE UNIQUE INDEX "action_resourceId_name_key" ON "action"("resourceId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "access_profile_organizationId_name_key" ON "access_profile"("organizationId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "profile_grant_accessProfileId_resourceId_key" ON "profile_grant"("accessProfileId", "resourceId");

-- CreateIndex
CREATE INDEX "access_profile_assignment_userId_organizationId_idx" ON "access_profile_assignment"("userId", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "access_profile_assignment_accessProfileId_userId_organizati_key" ON "access_profile_assignment"("accessProfileId", "userId", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "condition_set_name_key" ON "condition_set"("name");

-- CreateIndex
CREATE INDEX "policy_accessProfileId_idx" ON "policy"("accessProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "relationship_tie_subjectUserId_relation_resourceInstanceId_key" ON "relationship_tie"("subjectUserId", "relation", "resourceInstanceId");

-- AddForeignKey
ALTER TABLE "membership" ADD CONSTRAINT "membership_hierarchyNodeId_fkey" FOREIGN KEY ("hierarchyNodeId") REFERENCES "hierarchy_node"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hierarchy_node" ADD CONSTRAINT "hierarchy_node_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hierarchy_node" ADD CONSTRAINT "hierarchy_node_parentNodeId_fkey" FOREIGN KEY ("parentNodeId") REFERENCES "hierarchy_node"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "action" ADD CONSTRAINT "action_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_grant" ADD CONSTRAINT "profile_grant_accessProfileId_fkey" FOREIGN KEY ("accessProfileId") REFERENCES "access_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_grant" ADD CONSTRAINT "profile_grant_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_profile_assignment" ADD CONSTRAINT "access_profile_assignment_accessProfileId_fkey" FOREIGN KEY ("accessProfileId") REFERENCES "access_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "policy" ADD CONSTRAINT "policy_accessProfileId_fkey" FOREIGN KEY ("accessProfileId") REFERENCES "access_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "policy" ADD CONSTRAINT "policy_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "policy" ADD CONSTRAINT "policy_actionId_fkey" FOREIGN KEY ("actionId") REFERENCES "action"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "policy" ADD CONSTRAINT "policy_conditionSetId_fkey" FOREIGN KEY ("conditionSetId") REFERENCES "condition_set"("id") ON DELETE SET NULL ON UPDATE CASCADE;
