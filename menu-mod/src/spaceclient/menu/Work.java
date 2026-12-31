package spaceclient.menu;

import java.util.concurrent.*;

/**
 * Background work. Java's own shared threads can't see the game's classes the way Fabric loads them: a part of the game that
 * is used there for the first time breaks until the game is closed (that is how joining servers once broke). These threads can.
 */
final class Work {
    private Work() { }
    static final ExecutorService POOL = Executors.newCachedThreadPool(r -> { Thread t = new Thread(r, "Space Client work"); t.setDaemon(true); t.setContextClassLoader(Work.class.getClassLoader()); return t; });
}
