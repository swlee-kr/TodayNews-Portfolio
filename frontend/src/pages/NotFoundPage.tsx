import { Link } from "react-router";
import { Icon } from "@/components/Icon";

export default function NotFoundPage() {
  return (
    <div className="container" style={{ paddingTop: 64 }}>
      <div className="card state">
        <Icon name="inbox" />
        <h1 className="state-title">페이지를 찾을 수 없어요</h1>
        <p>주소가 바뀌었거나 삭제된 페이지예요.</p>
        <Link to="/" className="btn btn-primary">
          뉴스 홈으로
        </Link>
      </div>
    </div>
  );
}
