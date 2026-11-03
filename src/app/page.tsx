import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/journey/About";
import { Chapter } from "@/components/journey/Chapter";
import { Ascent } from "@/components/journey/Ascent";
import { SpaceChapterView } from "@/components/journey/SpaceChapterView";
import { MissionLog } from "@/components/hack2future/MissionLog";
import { Events } from "@/components/events/Events";
import { Register } from "@/components/cta/Register";
import { Footer } from "@/components/layout/Footer";
import { DAYS } from "@/lib/chapters";
import { getEvents } from "@/lib/events";

export default async function Page() {
  const payload = await getEvents();

  return (
    <>
      <Hero />
      <About />
      <div id="journey">
        {DAYS.map((d) => (
          <Chapter key={d.id} day={d} events={payload.events} />
        ))}
      </div>
      <Ascent />
      <SpaceChapterView />
      <MissionLog />
      <Events payload={payload} />
      <Register />
      <Footer />
    </>
  );
}
