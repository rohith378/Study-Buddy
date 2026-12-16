export default function LoadError() {
  return (
    <div role="alert" className="panel text-center m-5">
      <h2>We couldn’t load your data</h2>
      <p className="my-3 text-sm text-gray-500">Check your connection and try again.</p>
      <button className="action" onClick={() => location.reload()}>
        Try again
      </button>
    </div>
  )
}
