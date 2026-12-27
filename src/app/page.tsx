import { Dock } from "@/components/hand/Dock";
import { Hero } from "@/components/hand/Hero";
import { Network } from "@/components/hand/Network";
import { Outro } from "@/components/hand/Outro";
import { AutoVideo } from "@/components/Media";
import { CrashLab } from "@/components/play/CrashLab";
import { Desktop } from "@/components/play/Desktop";
import { Dungeon } from "@/components/play/Dungeon";
import { Goblin } from "@/components/play/Goblin";
import { Piano } from "@/components/play/Piano";
import { Telekinesis } from "@/components/play/Telekinesis";
import { Room } from "@/components/Room";
import { hydra } from "@/content/projects/hydra";
import { SITE_URL, certificates, jobs, profile } from "@/content/profile";

const ld = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": `${SITE_URL}/#profile`,
  url: `${SITE_URL}/`,
  name: `${profile.name}, AI engineering portfolio`,
  mainEntity: { "@id": `${SITE_URL}/#person` },
  primaryImageOfPage: { "@id": `${SITE_URL}/#portrait` },
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Hero />

      <div id="work">
        <Room
          slug="gestbot"
          title={["407 numbers", "did that"]}
          lead="This is the network that was reading the hand, drawn as it thinks. It was made to fit on an Arduino, a chip with 2 KB of memory. The same weights are running in this page."
          facts={[
            { value: "2.08 ms", label: "per decision on a simulated Arduino chip" },
            { value: "83%", label: "right on photos of 929 real people, after training only on computer-made hands" },
            { value: "98%", label: "for the next version, which has also seen real photos" },
          ]}
        >
          <div className="wrap">
            <Network />
          </div>
        </Room>

        <Room
          slug="declic"
          title={["DÉCLIC"]}
          lead="A music teacher in one app. It listens to you play, watches your fingers, reads a photo of your score and tells you what to practise next. More than ten AI models, all on a normal laptop."
          facts={[
            { value: "99.7%", label: "of notes read exactly from printed four-part scores it had never seen" },
            { value: "~1,000", label: "automated tests" },
          ]}
          className="room--piano"
        >
          <Piano />
        </Room>

        <Room
          slug="reward-goblin"
          title={["Reward", "Goblin"]}
          lead="I told an AI to push a box into the exit and paid it in points. It found a way to earn the points without doing the job. These are recordings of real trained agents."
          facts={[
            { value: "53.5 to 3.9", label: "points: the cheater against the honest solution" },
            { value: "7 of 7", label: "badly written rules paid the cheater more than the honest solution" },
            { value: "80%", label: "success once the rule paid for the result, on the map it trained on" },
          ]}
        >
          <div className="wrap">
            <Goblin />
          </div>
        </Room>

        <Room
          slug="agent-crash-lab"
          title={["Agent", "Crash Lab"]}
          lead="An AI agent is paying for an order and its process dies. When it comes back, does the customer pay twice? Pick the moment and find out."
          facts={[
            { value: "35 of 92", label: "recorded scenarios repeated a payment or a message" },
            { value: "3 for 3", label: "every scenario gave the same result each time" },
          ]}
        >
          <div className="wrap">
            <CrashLab />
          </div>
        </Room>

        <Room
          slug="memory-dungeon"
          title={["Dungeon", "with Amnesia"]}
          lead="At the start, a torch shows this agent a symbol, then goes out for good. The agent needs that symbol 33 decisions later to escape. Each column is what it is holding in memory."
          facts={[
            { value: "100 of 100", label: "escapes with its memory intact" },
            { value: "43 of 100", label: "when the memory is erased halfway" },
          ]}
        >
          <div className="wrap">
            <Dungeon />
          </div>
        </Room>

        <Room
          slug="vector"
          title={["Vector"]}
          lead="Move the windows of a real Windows PC with your bare hands and an ordinary webcam. Pinch to grab, let go while moving to throw."
          facts={[
            { value: "0", label: "accidental clicks, drags or throws in the stress test with random hand movements" },
            { value: "120 Hz", label: "movement, from a 30 frames per second camera" },
          ]}
        >
          <div className="wrap">
            <Desktop />
          </div>
        </Room>

        <Room
          slug="telekinesis"
          title={["Telekinesis"]}
          lead="Touch something on your desk through the webcam, pinch, and lift it out of the picture. The app fills in the desk behind it, on a laptop with no graphics card. These frames are the real app working on a drawn desk."
        >
          <div className="wrap">
            <Telekinesis />
          </div>
        </Room>

        <Room
          slug="hydra"
          title={["Hydra"]}
          lead="A desktop app that runs coding agents as a team. One plans, one builds, another reviews, and Hydra runs the tests itself. This is a real mission, replayed."
          facts={[{ value: "Blocked", label: "One mission broke a test. Hydra caught it and nothing reached the project." }]}
        >
          <div className="wrap">
            <div className="screen">
              <AutoVideo media={hydra.cover!} />
            </div>
          </div>
        </Room>
      </div>

      <section className="room tone-white about" id="about" data-room aria-labelledby="about-h">
        <div className="wrap about__grid">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/melek-portrait.webp" alt="Melek Moalla" width={800} height={1000} loading="lazy" />
          <div>
            <h2 id="about-h" className="title">
              <span>First in</span>
              <span>my year</span>
            </h2>
            <p className="lead">
              I&apos;m in my fourth year of AI engineering at ESPRIT in Tunis and graduate in 2028. I&apos;ve done three internships, and I also build websites
              and loyalty apps for <a href={profile.business}>local businesses</a>.
            </p>
            <h3>Internships</h3>
            <ul className="jobs">
              {jobs.map((j) => (
                <li key={j.where}>
                  <b>{j.where}</b>
                  <span>
                    {j.role}, {j.when}
                  </span>
                  <p>{j.what}</p>
                </li>
              ))}
            </ul>
            <h3>Certificates</h3>
            <ul className="certs">
              {certificates.map((c) => (
                <li key={c.url}>
                  <a href={c.url}>
                    <b>{c.by}</b> {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Outro />
      <Dock />
    </>
  );
}
