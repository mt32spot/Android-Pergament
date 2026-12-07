import { useEffect, useState } from "react";
import { useApp } from "@/app";
import { api, type CatalogEntry, type HomeLists } from "@/lib/api";
import { t } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Cover } from "@/components/cover";
import { Button } from "@/components/ui/button";

export function HomeView() {
  const { lang, setView } = useApp();
  const [lists, setLists] = useState<HomeLists | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.homeLists(lang, new Date().toISOString().slice(0, 10)).then(
      (l) => { setLists(l); setLoading(false); },
      () => setLoading(false),
    );
  }, [lang]);

  const open = (entry: CatalogEntry) => {
    // open in reader
  };

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-semibold">{t("Home")}</h1>
      {loading && <p className="text-muted">{t("Loading…")}</p>}
      {lists?.dailyText && (
        <section>
          <h2 className="text-lg font-medium mb-2">{t("Today's text")}</h2>
          <Card className="p-4">
            <p className="text-sm">{lists.dailyText.item.title}</p>
          </Card>
        </section>
      )}
      {lists?.teachingToolbox && lists.teachingToolbox.length > 0 && (
        <section>
          <h2 className="text-lg font-medium mb-2">{t("Teaching Toolbox")}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {lists.teachingToolbox.map((e) => (
              <Card key={e.item.key_symbol} className="p-3 cursor-pointer" onClick={() => open(e)}>
                <Cover src={e.imageUrl} alt={e.item.title} />
                <p className="text-xs mt-2 line-clamp-2">{e.item.title}</p>
              </Card>
            ))}
          </div>
        </section>
      )}
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setView("library")}>{t("Library")}</Button>
        <Button variant="outline" onClick={() => setView("bible")}>{t("Bible")}</Button>
      </div>
    </div>
  );
}
