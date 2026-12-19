import {Link, useParams, useSearchParams} from "react-router-dom";
import ListeningExam from "./ListeningExam.jsx";
import {useEffect, useState} from "react";
import PartSelectionPage from "../../components/sections/PartSelectionPage.jsx";
import {getListeningTest} from "../../services/listeningAdminApi.js";

const ListeningExamPage = () =>{
    const [ListeningTest, setListeningTest] = useState(null);
    const [loadError, setLoadError] = useState("");

    const {examid} = useParams();
    const [sp] = useSearchParams()
    const mode = sp.get("mode");
    const part = sp.get("part");
    const attemptId = sp.get("attemptId");
    useEffect(() => {
        let active = true;
        getListeningTest(examid)
            .then(data => { if (active) setListeningTest(data); })
            .catch(error => {
                console.error("Lỗi tải đề Listening:", error);
                if (active) setLoadError("Không thể tải đề Listening. Vui lòng thử lại sau.");
            });
        return () => { active = false; };
    },[examid])
    if (loadError) {
        return <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center font-bold text-red-700">
            {loadError}
            <Link to="/listening" className="text-brand-dark underline underline-offset-4">Về danh sách đề</Link>
        </div>
    }
    if (mode === "review") {
        return (
            <ListeningExam
                mode="review"
                part={part}
                ListeningTest={ListeningTest}
                attemptId={attemptId}
            />
        );
    }
    // full_test: đi thi, có giới hạn giờ. full_practice: luyện cả đề, không giới hạn giờ.
    else if(mode==="full_test" || mode==="full_practice"){
        return <ListeningExam mode={mode} ListeningTest={ListeningTest} />
    }
    else if(part!=null){
        return <ListeningExam mode="practice" part={part} ListeningTest={ListeningTest}/>
    }
    else return <PartSelectionPage examid={examid} type="listening" test={ListeningTest}/>
}
export default ListeningExamPage;
