"use client";
import { useState } from "react";
import { SuperBoard } from "../../components/superBoard/SuperBoard";
import { SmartButton } from "../../smart";

const Chess = () => {
  const updateStats = (courseName, chapterName, line, score) => {
    server.post(user, "updateStats", {
      uid: user.uid,
      nbLines: chapter.lines.length,
      courseName: courseName,
      chapterName: chapterName,
      line: line,
      score: score,
    });
    return "Launched";
  };

  return (
    <>
      <section />
      <section className="section">
        <div className="container text-center py-4" data-aos="fade-up">
          <h2>Chess</h2>
          <p className="text-muted">Improve your chess skills.</p>
        </div>
        <div className="container" data-aos="fade-up">
          <SuperBoard
            key={courseName + "_" + chapIndex + "_" + lineIndex}
            teacher={teacherName}
            course={courseName}
            chapter={chapter.name}
            video={chapter.video}
            picture={course.teacher_pic}
            description={chapter.desc}
            line={lineIndex + 1}
            nbLines={chapter.lines.length}
            fen={chapter.fen}
            orientation={chapter.orientation}
            moves={chapter.lines[lineIndex] || []}
            transitionDuration={100}
            changeLine={(e) => changeLine()}
            toggleShowScore={() => {
              setShowScore((show) => !show);
            }}
            showScore={showScore}
            updateStats={updateStats}
          />
        </div>
      </section>
    </>
  );
};

export default Chess;
