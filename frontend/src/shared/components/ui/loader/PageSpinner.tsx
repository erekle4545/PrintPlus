export default function PageSpinner() {
    return (
        <div className="container py-5">
            <div className="text-center">
                <div className="spinner-border" role="status">
                    <span className="visually-hidden">იტვირთება...</span>
                </div>
            </div>
        </div>
    );
}
