import React, { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { Project } from "../types";

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

const titleStyle = "text-base font-semibold leading-snug tracking-[-0.02em] text-zinc-950";
const bodyStyle = "text-[14px] leading-[1.55] text-zinc-700";
const focusStyle = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const projectId = project?.id;

  useEffect(() => {
    const element = dialog.current;
    if (projectId && element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, [projectId]);

  if (!project) return null;

  const sections = [
    { title: "Overview", text: project.fullDescription },
    { title: "Problem statement", text: project.problemStatement },
    { title: "Solution & approach", text: project.solution },
  ];

  return (
    <dialog
      ref={dialog}
      aria-labelledby="portfolio-project-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-[1320px] overflow-hidden rounded-3xl border border-zinc-200 bg-white p-0 text-zinc-950 shadow-2xl backdrop:bg-zinc-950/55 backdrop:backdrop-blur-sm sm:w-[calc(100%-3rem)]"
    >
      <div className="flex max-h-[92dvh] min-h-0 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-zinc-200 px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium leading-tight text-zinc-600">{project.type}</p>
            <h2 id="portfolio-project-title" className="break-words text-xl font-semibold leading-tight tracking-[-0.035em] sm:text-[26px]">
              {project.title}
            </h2>
          </div>
          <button type="button" aria-label="Close project details" onClick={onClose}
            className={"inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 " + focusStyle}>
            <X size={19} aria-hidden="true" />
          </button>
        </header>

        <div data-project-detail-split className="grid min-h-0 grid-cols-1 overflow-y-auto overscroll-contain lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:overflow-hidden">
          <div data-project-detail-media className="min-w-0 space-y-4 bg-[#eff0f2] p-4 sm:p-6 lg:overflow-y-auto lg:overscroll-contain">
            <div className="overflow-hidden rounded-2xl border border-zinc-300 bg-zinc-950">
              {project.video ? (
                <video key={project.video} src={project.video} poster={project.image} aria-label={project.title + " video"}
                  controls autoPlay muted loop playsInline preload="metadata"
                  className="block aspect-video w-full object-contain" />
              ) : (
                <img src={project.image} alt={project.title}
                  className="block aspect-video w-full bg-zinc-100 object-contain" />
              )}
            </div>
            {project.screenshots?.map(({ src, alt }) => (
              <img key={src} src={src} alt={alt} loading="lazy"
                className="block h-auto w-full rounded-2xl border border-zinc-300 bg-white" />
            ))}
          </div>

          <div data-project-detail-text className="min-w-0 bg-white px-5 py-5 sm:px-7 sm:py-6 lg:overflow-y-auto lg:overscroll-contain">
            {sections.filter(({ text }) => Boolean(text)).map(({ title, text }) => (
              <section key={title} className="border-b border-zinc-200 pb-4 pt-4 first:pt-0">
                <h3 className={titleStyle}>{title}</h3>
                <p className={"mt-1.5 " + bodyStyle}>{text}</p>
              </section>
            ))}

            {project.outcomes.length > 0 && (
              <section className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <h3 className="text-base font-semibold leading-snug tracking-[-0.02em] text-blue-950">Key outcomes</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-[1.55] text-blue-950 marker:text-blue-700">
                  {project.outcomes.map((outcome, index) => <li key={index}>{outcome}</li>)}
                </ul>
              </section>
            )}

            <dl className="mt-5 grid gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div>
                <dt className="text-xs font-medium text-zinc-600">Role</dt>
                <dd className="mt-0.5 text-sm font-semibold leading-snug text-zinc-950">{project.role}</dd>
              </div>
              {project.techStack.length > 0 && (
                <div>
                  <dt className="text-xs font-medium text-zinc-600">Tech stack</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {project.techStack.map((tech) => (
                      <span key={tech} className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800">{tech}</span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>

            {(project.links.live || project.links.github) && (
              <div className="mt-5 flex flex-wrap gap-2.5">
                {project.links.live && (
                  <a href={project.links.live} target="_blank" rel="noopener noreferrer"
                    className={"inline-flex min-h-10 items-center gap-2 rounded-full bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 " + focusStyle}>
                    Live demo <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
                {project.links.github && (
                  <a href={project.links.github} target="_blank" rel="noopener noreferrer"
                    className={"inline-flex min-h-10 items-center gap-2 rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:border-zinc-700 " + focusStyle}>
                    GitHub repo <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default ProjectModal;
