import React from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import type { WorkGrade } from "../../ai/saku/SakuWork";

const SOURCE: Record<WorkGrade["gradedBy"], string> = {
  claude: "Marked by Saku",
  offline: "Rough estimate",
  recording: "Measured from your recording",
};

function Lines({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <View>
      <Text className="text-sm text-typography-600 mb-1">{label}</Text>
      {items.map((line, i) => (
        <Text key={i} className="text-typography-950 mb-1">
          {line}
        </Text>
      ))}
    </View>
  );
}

/** A finished rep's grading. */
export function GradeCard({ grade, xpAwarded }: { grade: WorkGrade; xpAwarded?: number }) {
  return (
    <Card className="p-4 bg-background-100">
      <VStack space="lg">
        <HStack className="justify-between items-end">
          <View>
            <Text className="text-xs text-typography-600">{SOURCE[grade.gradedBy]}</Text>
            <Text className="text-2xl font-bold text-typography-950">{grade.total}/100</Text>
          </View>
          {xpAwarded ? <Text className="text-typography-700">XP +{xpAwarded}</Text> : null}
        </HStack>

        <Text className="text-typography-950 leading-6">{grade.summary}</Text>

        <VStack space="sm">
          {Object.entries(grade.scores).map(([name, value]) => (
            <View key={name}>
              <HStack className="justify-between mb-1">
                <Text className="text-sm text-typography-700">{name}</Text>
                <Text className="text-sm text-typography-700">{value}</Text>
              </HStack>
              <View className="h-2 bg-background-200 rounded-full overflow-hidden">
                <View className="h-2 bg-primary-500 rounded-full" style={{ width: `${value}%` }} />
              </View>
            </View>
          ))}
        </VStack>

        <Lines label="What worked" items={grade.strengths} />
        <Lines label="What to fix" items={grade.weaknesses} />

        {grade.rewrite ? (
          <View>
            <Text className="text-sm text-typography-600 mb-1">You wrote</Text>
            <Text className="text-typography-800 mb-3">{grade.original}</Text>
            <Text className="text-sm text-typography-600 mb-1">Saku would write</Text>
            <Text className="text-typography-950">{grade.rewrite}</Text>
          </View>
        ) : null}

        {grade.next ? <Lines label="Next time" items={[grade.next]} /> : null}
      </VStack>
    </Card>
  );
}
