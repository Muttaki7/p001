/** Decorative rotating cubes behind the sign-in screens. */
export function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      {[0, 1, 2].map((cube) => (
        <div className="cube" key={cube}>{[0, 1, 2, 3, 4, 5].map((face) => <i key={face} />)}</div>
      ))}
    </div>
  );
}
