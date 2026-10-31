import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/journey/About";
import { Odyssey } from "@/components/journey/Odyssey";
import { MissionLog } from "@/components/hack2future/MissionLog";
import { Events } from "@/components/events/Events";
import { Register } from "@/components/cta/Register";
import { Footer } from "@/components/layout/Footer";
import { getEvents } from "@/lib/events";

export default async function Page() {
  const payload = await getEvents();

  return (
    <>
      <Hero />
      <About />
      <Odyssey events={payload.events} />
      <MissionLog />
      <Events payload={payload} />
      <Register />
      <Footer />
    </>
  );
}
