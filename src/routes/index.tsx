import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useSession } from "@/components/conecta/session";
import { publicOptions } from "@/lib/conecta/data.functions";
import { pageHead } from "@/lib/conecta/meta";
import { serviceIntent } from "@/lib/conecta/service-intent";
import { useDashboard } from "@/components/conecta/use-dashboard";
import {
  CompanyDashboard,
  HirerDashboard,
  JobDashboard,
  ProviderDashboard,
} from "@/components/conecta/dashboards";
import { Landing } from "@/components/conecta/landing";
import workspace from "@/assets/conecta-workspace.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead(
      "Seu espaço profissional",
      "Conecte oportunidades, valorize suas competências e encontre o próximo passo da sua carreira na CONECTA IA.",
    );
    return {
      meta: [
        ...head.meta,
        { property: "og:image", content: workspace.url },
        { name: "twitter:image", content: workspace.url },
      ],
    };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(publicOptions),
  component: Home,
});

function Home() {
  const { user, loading } = useSession();
  const { data } = useSuspenseQuery(publicOptions);
  const dash = useDashboard(user?.id);
  if (!user)
    return loading ? (
      <div className="cx-lp-loading" aria-busy="true" aria-label="Carregando" />
    ) : (
      <Landing jobs={data.opportunities.length} people={data.profiles.length} />
    );
  if (!dash.data) return <HomeSkeleton />;
  const first =
    (typeof user.user_metadata["full_name"] === "string"
      ? user.user_metadata["full_name"].split(" ")[0]
      : null) ||
    dash.data.profile?.name?.split(" ")[0] ||
    "por aqui";
  const intent = serviceIntent(user.user_metadata["service_intent"]);
  if (intent === "hire")
    return dash.data.company ? (
      <CompanyDashboard d={dash.data} company={dash.data.company} people={data.profiles} selfId={user.id} />
    ) : (
      <HirerDashboard d={dash.data} name={first} people={data.profiles} selfId={user.id} />
    );
  if (intent === "job") return <JobDashboard d={dash.data} name={first} opportunities={data.opportunities} />;
  return <ProviderDashboard d={dash.data} name={first} opportunities={data.opportunities} />;
}


function HomeSkeleton() {
  return (
    <div className="cx-dash relative overflow-hidden p-8 rounded-3xl bg-gradient-to-br from-emerald-950/20 via-background to-background backdrop-blur-2xl border border-emerald-500/20 shadow-2xl" aria-busy="true" aria-label="Carregando seu painel">
      <div className="cx-skeleton h-64 rounded-2xl animate-pulse bg-emerald-500/10" />
      <div className="cx-stats grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="cx-skeleton h-32 rounded-2xl animate-pulse bg-emerald-500/10" />
        ))}
      </div>
      <div className="cx-skeleton h-48 rounded-2xl animate-pulse bg-emerald-500/10 mt-6" />
    </div>
  );
}
