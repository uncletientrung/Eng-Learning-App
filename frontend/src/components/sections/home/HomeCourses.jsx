import CourseBanner from './CourseBanner'
import AboutAndConsult from './AboutAndConsult'
import '../HeroClouds.css'
import './HomeCourses.css'

// Phần dưới skill cards: dùng lại nền trời mây của trang chủ.
function HomeCourses() {
  return (
    <section className="home-sky home-courses relative overflow-hidden pb-20 pt-6">
      <div className="home-sky__clouds" aria-hidden="true">
        <span className="home-sky__cloud home-sky__cloud--one" />
        <span className="home-sky__cloud home-sky__cloud--two" />
        <span className="home-sky__cloud home-sky__cloud--three" />
        <span className="home-sky__cloud home-sky__cloud--four" />
      </div>
      <div className="relative z-10 mx-auto flex max-w-[1300px] flex-col gap-12 px-4 md:px-8">
        <CourseBanner />
        <AboutAndConsult />
      </div>
    </section>
  )
}

export default HomeCourses
