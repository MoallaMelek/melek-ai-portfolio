import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="tone-yellow">
      <div className="wrap nf">
        <h1 className="title">
          <span>No page</span>
          <span>here</span>
        </h1>
        <p className="lead">The address is wrong or the page has moved. All the projects are on the home page.</p>
        <p>
          <Link className="btn" href="/#work">
            See the projects
          </Link>
        </p>
      </div>
    </div>
  );
}
