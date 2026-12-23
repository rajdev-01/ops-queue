export type Agent = {
  id: string;
  name: string;
  skills: string[];
  capacityPoints: number;
};

export type Request = {
  id: string;
  title: string;
  priority: number;
  createdAt: string;
  skill: string;
  effortPoints: number;
  agentId: string | null;
  reason: string | null;
};
