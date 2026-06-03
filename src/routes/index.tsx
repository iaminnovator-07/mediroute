import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { IntroLoader } from "@/components/IntroLoader";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Story } from "@/components/Story";
import { Features } from "@/components/Features";
import { PhoneDemo } from "@/components/PhoneDemo";
import { WhyExist } from "@/components/WhyExist";
import { Vision } from "@/components/Vision";
import { Testimonials } from "@/components/Testimonials";
import { MadeBySygnix } from "@/components/MadeBySygnix";
import { Footer } from "@/components/Footer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediRoute AI — Find medicines before time runs out · by SYGNIX" },
      {
        name: "description",
        content:
          "MediRoute AI is an AI-powered healthcare accessibility platform helping patients discover medicines in real-time and reduce treatment delays.",
      },
      { property: "og:title", content: "MediRoute AI by SYGNIX" },
      {
        property: "og:description",
        content: "Find medicines faster, safer, nearby and affordable.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const seen = sessionStorage.getItem("sygnix_intro");
      if (seen) setLoading(false);
    }
  }, []);

  return (
    <div className="relative min-h-screen">
      <AnimatePresence>
        {loading && (
          <IntroLoader
            onDone={() => {
              sessionStorage.setItem("sygnix_intro", "1");
              setLoading(false);
            }}
          />
        )}
      </AnimatePresence>

      <Navbar />
      <main>
        <Hero />
        <Story />
        <Features />
        <PhoneDemo />
        <WhyExist />
        <Vision />
        <Testimonials />
        <MadeBySygnix />
      </main>
      <Footer />
    </div>
  );
}
